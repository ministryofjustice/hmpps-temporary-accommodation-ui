import { DeepMocked, createMock } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'

import type { ReferralHistorySystemNote, TemporaryAccommodationApplication } from '@approved-premises/api'
import { ErrorsAndUserInput, GroupedApplications, TimelineItem } from '@approved-premises/ui'
import { ApplicationService, PersonService, TimelineService } from '../../services'
import TasklistService from '../../services/tasklistService'
import {
  activeOffenceFactory,
  applicationFactory,
  personFactory,
  referralHistorySystemNoteFactory,
  risksFactory,
} from '../../testutils/factories'
import { catchValidationErrorOrPropogate, fetchErrorsAndUserInput, insertGenericError } from '../../utils/validation'
import ApplicationsController from './applicationsController'

import config from '../../config'
import { CallConfig } from '../../data/restClient'
import paths from '../../paths/apply'
import { firstPageOfApplicationJourney, getResponses } from '../../utils/applicationUtils'
import { DateFormats } from '../../utils/dateUtils'
import extractCallConfig from '../../utils/restUtils'
import { SanitisedError } from '../../sanitisedError'

jest.mock('../../utils/validation')
jest.mock('../../utils/applicationUtils')
jest.mock('../../services/tasklistService')
jest.mock('../../utils/restUtils')

describe('applicationsController', () => {
  const callConfig = { token: 'some-call-config-token' } as CallConfig

  let request: DeepMocked<Request> = createMock<Request>()
  let response: DeepMocked<Response> = createMock<Response>({})
  const next: DeepMocked<NextFunction> = jest.fn()

  const applicationService = createMock<ApplicationService>({})
  const timelineService = createMock<TimelineService>({})
  const personService = createMock<PersonService>({})

  let applicationsController: ApplicationsController

  beforeEach(() => {
    applicationsController = new ApplicationsController(applicationService, timelineService, personService)
    request = createMock<Request>()
    response = createMock<Response>({})
    ;(extractCallConfig as jest.MockedFn<typeof extractCallConfig>).mockReturnValue(callConfig)
  })

  describe('confirmOverride', () => {
    const person = personFactory.build()
    const offence = activeOffenceFactory.build()
    const referral = { referredBy: 'FAMA', referralContext: 'eligible' }

    beforeEach(() => {
      jest.clearAllMocks()
      personService.findByCrn.mockResolvedValue(person)
      personService.getOffences.mockResolvedValue([offence])
    })

    it('maps the FAMA context query to the confirmation page', async () => {
      request = createMock<Request>({
        query: { crn: person.crn, context: 'eligible' },
      })

      await applicationsController.confirmOverride()(request, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'applications/pages/eligibility-exception/confirm-details',
        expect.objectContaining({ crn: person.crn, offenceId: offence.offenceId, referral }),
      )
    })

    it('redirects to referrals when no context is provided', async () => {
      request = createMock<Request>({ query: { crn: person.crn } })

      await applicationsController.confirmOverride()(request, response, next)

      expect(response.redirect).toHaveBeenCalledWith(paths.applications.index.pattern)
      expect(personService.findByCrn).not.toHaveBeenCalled()
    })

    it('redirects to referrals when the CRN is absent', async () => {
      request = createMock<Request>({ query: { context: 'eligible' } })

      await applicationsController.confirmOverride()(request, response, next)

      expect(response.redirect).toHaveBeenCalledWith(paths.applications.index.pattern)
      expect(personService.findByCrn).not.toHaveBeenCalled()
    })

    it('does not preselect an offence when there are multiple offences', async () => {
      personService.getOffences.mockResolvedValue([offence, activeOffenceFactory.build()])
      request = createMock<Request>({ query: { crn: person.crn, context: 'eligible' } })

      await applicationsController.confirmOverride()(request, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'applications/pages/eligibility-exception/confirm-details',
        expect.objectContaining({ offenceId: null, referral }),
      )
    })

    it('renders guidance on a missing NOMS number when the offences lookup returns 404', async () => {
      personService.getOffences.mockRejectedValue(<SanitisedError>{ data: { status: 404 } })
      request = createMock<Request>({ query: { crn: person.crn, context: 'eligible' } })

      await applicationsController.confirmOverride()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/people/missingNoms')
    })

    it.each(['findByCrn', 'getOffences'] as const)('propagates %s failures', async method => {
      const error = new Error('Lookup failed')
      personService[method].mockRejectedValue(error)
      request = createMock<Request>({ query: { crn: person.crn, context: 'eligible' } })

      await expect(applicationsController.confirmOverride()(request, response, next)).rejects.toBe(error)
      expect(response.render).not.toHaveBeenCalled()
    })

    it('rejects invalid context query values', async () => {
      request = createMock<Request>({ query: { crn: person.crn, context: ['eligible', 'other'] } })

      await expect(applicationsController.confirmOverride()(request, response, next)).rejects.toMatchObject({
        status: 400,
      })
      expect(personService.findByCrn).not.toHaveBeenCalled()
    })
  })

  describe('index', () => {
    it('renders the index view', async () => {
      const applications: GroupedApplications = {
        inProgress: [],
        submitted: [],
        rejected: [],
      }

      applicationService.getAllForLoggedInUser.mockResolvedValue(applications)

      const requestHandler = applicationsController.index()

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/index', {
        applications,
      })
      expect(applicationService.getAllForLoggedInUser).toHaveBeenCalled()
    })
  })

  describe('start', () => {
    it('renders the start page', () => {
      const requestHandler = applicationsController.start()

      requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/start')
    })
  })

  describe('show', () => {
    const application = createMock<TemporaryAccommodationApplication>({ person: { crn: 'some-crn' } })
    const risks = risksFactory.build()
    const originalLiveRiskDataEnabled = config.flags.liveRiskDataEnabled

    beforeEach(() => {
      config.flags.liveRiskDataEnabled = true
      request = createMock<Request>({
        params: { id: application.id },
      })
      personService.getRiskProfile.mockReset()
      personService.getRiskProfile.mockResolvedValue(risks)
    })

    afterEach(() => {
      config.flags.liveRiskDataEnabled = originalLiveRiskDataEnabled
    })

    it('fetches the application from session or the API and renders the task list with live risks', async () => {
      const requestHandler = applicationsController.show()
      const stubTaskList = jest.fn()

      applicationService.getApplicationFromSessionOrAPI.mockResolvedValue(application)
      ;(TasklistService as jest.Mock).mockImplementation(() => {
        return stubTaskList
      })
      ;(fetchErrorsAndUserInput as jest.Mock).mockReturnValue({ errors: {}, errorSummary: [], userInput: {} })

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/show', {
        application,
        risks,
        taskList: stubTaskList,
        errors: {},
        errorSummary: [],
      })

      expect(applicationService.findApplication).not.toHaveBeenCalledWith(callConfig, application.id)
      expect(personService.getRiskProfile).toHaveBeenCalledWith(callConfig, 'some-crn')
    })

    it('renders the task list with errors and user input if an error has been sent to the flash', async () => {
      const requestHandler = applicationsController.show()
      const stubTaskList = jest.fn()

      applicationService.getApplicationFromSessionOrAPI.mockResolvedValue(application)
      ;(TasklistService as jest.Mock).mockImplementation(() => {
        return stubTaskList
      })
      const errorsAndUserInput = createMock<ErrorsAndUserInput>()
      ;(fetchErrorsAndUserInput as jest.Mock).mockReturnValue(errorsAndUserInput)

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/show', {
        application,
        risks,
        taskList: stubTaskList,
        errors: errorsAndUserInput.errors,
        errorSummary: errorsAndUserInput.errorSummary,
        ...errorsAndUserInput.userInput,
      })
    })
  })

  describe('new', () => {
    describe('If there is a CRN in the flash', () => {
      const person = personFactory.build()
      const offence = activeOffenceFactory.build()

      beforeEach(() => {
        request = createMock<Request>({
          flash: jest.fn().mockReturnValue([person.crn]),
        })
        personService.findByCrn.mockResolvedValue(person)
        personService.getOffences.mockResolvedValue([offence])
      })

      describe('if we fail to fetch offences', () => {
        it('should render guidance on missing NOMS number', async () => {
          const err = <SanitisedError>{ data: { status: 404 } }
          personService.getOffences.mockImplementation(() => {
            throw err
          })
          const requestHandler = applicationsController.new()

          await requestHandler(request, response, next)

          expect(response.render).toHaveBeenCalledWith('applications/people/missingNoms')
        })

        it('propagates unexpected errors', async () => {
          const error = new Error('Offence lookup failed')
          personService.getOffences.mockRejectedValue(error)

          await expect(applicationsController.new()(request, response, next)).rejects.toBe(error)
        })
      })

      describe('if an error has not been sent to the flash', () => {
        beforeEach(() => {
          ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
            return { errors: {}, errorSummary: [], userInput: {} }
          })
        })

        it('it should render the start of the application form', async () => {
          const requestHandler = applicationsController.new()

          await requestHandler(request, response, next)

          expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
            person,
            crn: person.crn,
            date: DateFormats.dateObjtoUIDate(new Date()),
            offenceId: offence.offenceId,
            errors: {},
            errorSummary: [],
          })
          expect(personService.findByCrn).toHaveBeenCalledWith(callConfig, person.crn)
          expect(request.flash).toHaveBeenCalledWith('crn')
        })

        it('should not send an offence ID to the view if there are more than one offences returned', async () => {
          const offences = activeOffenceFactory.buildList(2)
          personService.getOffences.mockResolvedValue(offences)

          const requestHandler = applicationsController.new()
          await requestHandler(request, response, next)

          expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
            person,
            crn: person.crn,
            date: DateFormats.dateObjtoUIDate(new Date()),
            offenceId: null,
            errors: {},
            errorSummary: [],
          })
        })
      })

      it('renders the form with errors and user input if an error has been sent to the flash', async () => {
        personService.findByCrn.mockResolvedValue(person)
        const errorsAndUserInput = createMock<ErrorsAndUserInput>()
        ;(fetchErrorsAndUserInput as jest.Mock).mockReturnValue(errorsAndUserInput)

        const requestHandler = applicationsController.new()

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
          person,
          crn: person.crn,
          date: DateFormats.dateObjtoUIDate(new Date()),
          offenceId: offence.offenceId,
          errors: errorsAndUserInput.errors,
          errorSummary: errorsAndUserInput.errorSummary,
          ...errorsAndUserInput.userInput,
        })
        expect(request.flash).toHaveBeenCalledWith('crn')
      })
    })

    describe('if there isnt a CRN present in the flash', () => {
      beforeEach(() => {
        request = createMock<Request>({
          flash: jest.fn().mockReturnValue([]),
        })
      })

      it('renders the CRN lookup page', async () => {
        ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
          return { errors: {}, errorSummary: [], userInput: {} }
        })

        const requestHandler = applicationsController.new()

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/new', {
          errors: {},
          errorSummary: [],
        })
      })
      it('renders the form with errors and user input if an error has been sent to the flash', async () => {
        const errorsAndUserInput = createMock<ErrorsAndUserInput>()
        ;(fetchErrorsAndUserInput as jest.Mock).mockReturnValue(errorsAndUserInput)

        const requestHandler = applicationsController.new()

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/new', {
          errors: errorsAndUserInput.errors,
          errorSummary: errorsAndUserInput.errorSummary,
          ...errorsAndUserInput.userInput,
        })
      })
    })
  })

  describe('create', () => {
    const application = applicationFactory.build()
    const offences = activeOffenceFactory.buildList(2)

    beforeEach(() => {
      jest.clearAllMocks()
      request = createMock<Request>()
      request.body.crn = 'some-crn'
      request.body.offenceId = offences[0].offenceId

      personService.getOffences.mockResolvedValue(offences)
      applicationService.createApplication.mockResolvedValue(application)
    })

    it('passes submitted referral values rather than query values to application creation', async () => {
      request = createMock<Request>({
        query: { referredBy: 'ignored', referralContext: 'ignored' },
        body: { crn: 'some-crn', offenceId: offences[0].offenceId, referredBy: 'FAMA', referralContext: 'eligible' },
      })

      await applicationsController.create()(request, response, next)

      expect(applicationService.createApplication).toHaveBeenCalledWith(
        callConfig,
        'some-crn',
        offences[0],
        'FAMA',
        'eligible',
      )
    })

    it('preserves referral values in the offence selection redirect', async () => {
      request.body.offenceId = null
      request.body.referredBy = 'FAMA'
      request.body.referralContext = 'eligible'

      await applicationsController.create()(request, response, next)

      expect(response.redirect).toHaveBeenCalledWith(
        '/referrals/people/some-crn/select-offence?referredBy=FAMA&referralContext=eligible',
      )
      expect(applicationService.createApplication).not.toHaveBeenCalled()
    })

    it('creates an application and redirects to the first page of the first step', async () => {
      const firstPage = '/foo/bar'
      ;(firstPageOfApplicationJourney as jest.Mock).mockReturnValue(firstPage)

      const requestHandler = applicationsController.create()

      await requestHandler(request, response, next)

      expect(applicationService.createApplication).toHaveBeenCalledWith(
        callConfig,
        'some-crn',
        offences[0],
        undefined,
        undefined,
      )
      expect(firstPageOfApplicationJourney).toHaveBeenCalledWith(application)
      expect(response.redirect).toHaveBeenCalledWith(firstPage)
    })

    it('redirects to the select offences step if an offence has not been provided', async () => {
      request.body.offenceId = null

      const requestHandler = applicationsController.create()

      await requestHandler(request, response, next)

      expect(response.redirect).toHaveBeenCalledWith(
        paths.applications.people.selectOffence({
          crn: request.body.crn,
        }),
      )
    })

    it('saves the application to the session', async () => {
      const requestHandler = applicationsController.create()

      await requestHandler(request, response, next)

      expect(request.session.application).toEqual(application)
    })
  })

  describe('submit', () => {
    it('calls the application service with the application ID if the checkbox is ticked', async () => {
      const application = applicationFactory.build()
      application.data = { 'basic-information': { 'sentence-type': '' } }
      applicationService.findApplication.mockResolvedValue(application)

      const requestHandler = applicationsController.submit()

      request.params.id = 'some-id'
      request.body.confirmation = 'submit'

      await requestHandler(request, response, next)

      expect(applicationService.findApplication).toHaveBeenCalledWith(callConfig, 'some-id')
      expect(getResponses).toHaveBeenCalledWith(application)
      expect(applicationService.submit).toHaveBeenCalledWith(callConfig, application)
      expect(response.redirect).toHaveBeenCalledWith(paths.applications.confirm({ id: 'some-id' }))
    })

    it("renders with errors if the checkbox isn't ticked", async () => {
      const application = applicationFactory.build()
      request.params.id = 'some-id'
      request.body.confirmation = ''
      applicationService.findApplication.mockResolvedValue(application)

      const requestHandler = applicationsController.submit()

      await requestHandler(request, response, next)

      expect(applicationService.findApplication).toHaveBeenCalledWith(callConfig, request)
      expect(insertGenericError).toHaveBeenCalledWith(expect.any(Error), 'confirmation', 'invalid')
      expect(catchValidationErrorOrPropogate).toHaveBeenCalledWith(
        request,
        response,
        (insertGenericError as jest.MockedFunction<typeof insertGenericError>).mock.lastCall[0],
        paths.applications.show({ id: 'some-id' }),
        'application',
      )
    })
  })

  describe('confirm', () => {
    it('renders the application submission confirmation page', async () => {
      const application = applicationFactory.build({
        data: {
          'placement-location': {
            'different-region': {
              regionName: 'London',
            },
          },
        },
      })
      applicationService.findApplication.mockResolvedValue(application)

      request.params.id = application.id
      const requestHandler = applicationsController.confirm()
      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/confirm', { regionName: 'London' })
    })
  })

  describe('full', () => {
    it('renders the full application page for submitted referrals', async () => {
      const application = createMock<TemporaryAccommodationApplication>()
      const submittedTimelineEvent: ReferralHistorySystemNote = referralHistorySystemNoteFactory.build({
        category: 'submitted',
      })
      const timelineEvents: Array<TimelineItem> = [
        {
          byline: { text: submittedTimelineEvent.createdByUserName },
          datetime: { timestamp: submittedTimelineEvent.createdAt, type: 'datetime' },
          html: undefined,
          label: { text: 'Referral submitted' },
        },
      ]

      request = createMock<Request>({
        params: { id: application.id },
      })

      timelineService.getTimelineForAssessment.mockResolvedValue(timelineEvents)

      const requestHandler = applicationsController.full()
      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/full', {
        application,
        timelineEvents,
        backLinkFragment: '#applications-submitted',
      })
    })
  })
})
