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
import {
  catchValidationErrorOrPropogate,
  fetchErrorsAndUserInput,
  generateErrorMessages,
  generateErrorSummary,
  insertGenericError,
} from '../../utils/validation'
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

  describe.each([
    ['newOverride', 'applications/pages/eligibility-override/confirm'],
    ['override', 'applications/pages/eligibility-override/submit'],
  ] as const)('%s', (method, view) => {
    const person = personFactory.build()

    beforeEach(() => {
      jest.clearAllMocks()
      personService.findByCrn.mockResolvedValue(person)
    })

    it('redirects to the referrals list when the CRN is missing', async () => {
      request = createMock<Request>({ query: {} })

      await applicationsController[method]()(request, response, next)

      expect(response.redirect).toHaveBeenCalledWith(paths.applications.index.pattern)
      expect(personService.findByCrn).not.toHaveBeenCalled()
    })

    it('renders the page for the requested person', async () => {
      request = createMock<Request>({ query: { crn: person.crn } })

      await applicationsController[method]()(request, response, next)

      expect(personService.findByCrn).toHaveBeenCalledWith(callConfig, person.crn)
      expect(response.render).toHaveBeenCalledWith(
        view,
        method === 'newOverride'
          ? { person, date: DateFormats.dateObjtoUIDate(new Date()) }
          : { person, crn: person.crn },
      )
    })

    it('propagates person lookup failures', async () => {
      const error = new Error('Person lookup failed')
      request = createMock<Request>({ query: { crn: person.crn } })
      personService.findByCrn.mockRejectedValue(error)

      await expect(applicationsController[method]()(request, response, next)).rejects.toBe(error)
    })
  })

  describe('submitOverride', () => {
    const person = personFactory.build()
    const validation = jest.requireActual<typeof import('../../utils/validation')>('../../utils/validation')

    beforeEach(() => {
      jest.clearAllMocks()
      personService.findByCrn.mockResolvedValue(person)
      ;(generateErrorMessages as jest.MockedFn<typeof generateErrorMessages>).mockImplementation(
        validation.generateErrorMessages,
      )
      ;(generateErrorSummary as jest.MockedFn<typeof generateErrorSummary>).mockImplementation(
        validation.generateErrorSummary,
      )
    })

    it.each([
      [
        {},
        {
          overrideReason: 'Select a reason for applying for a CAS placement',
          otherDetail: 'Enter details about selected reasons',
          overrideManagerName: 'Enter senior manager’s name',
        },
      ],
      [
        { overrideReason: 'other', otherDetail: '  ', overrideManagerName: 'Manager' },
        { otherDetail: 'Enter details about selected reasons' },
      ],
      [
        { overrideReason: 'femaleEarlyReferral', otherDetail: 'Details', overrideManagerName: '  ' },
        { overrideManagerName: 'Enter senior manager’s name' },
      ],
      [
        { overrideReason: 'invalid', otherDetail: 'Details', overrideManagerName: 'Manager' },
        { overrideReason: 'Select a reason for applying for a CAS placement' },
      ],
      [
        { overrideReason: ['other'], otherDetail: ['Details'], overrideManagerName: ['Manager'] },
        {
          overrideReason: 'Select a reason for applying for a CAS placement',
          otherDetail: 'Enter details about selected reasons',
          overrideManagerName: 'Enter senior manager’s name',
        },
      ],
      [
        { overrideReason: 'accommodationChange', overrideManagerName: 'Manager' },
        { otherDetail: 'Enter details about selected reasons' },
      ],
    ])('renders only the errors for invalid input %#', async (input, errors) => {
      const body = { crn: person.crn, ...input }
      request = createMock<Request>({ body })

      await applicationsController.submitOverride()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/pages/eligibility-override/submit', {
        crn: person.crn,
        person,
        userInput: body,
        errors: validation.generateErrorMessages(errors),
        errorSummary: validation.generateErrorSummary(errors),
      })
      expect(personService.findByCrn).toHaveBeenCalledWith(callConfig, person.crn)
      expect(personService.getOffences).not.toHaveBeenCalled()
      expect(applicationService.createApplication).not.toHaveBeenCalled()
    })

    it.each(['femaleEarlyReferral', 'accommodationChange', 'other'])(
      'creates a referral with a valid %s reason and one offence',
      async overrideReason => {
        const offence = activeOffenceFactory.build()
        const application = applicationFactory.build()
        request = createMock<Request>({
          body: { crn: person.crn, overrideReason, otherDetail: 'Details', overrideManagerName: 'Manager' },
        })
        personService.getOffences.mockResolvedValue([offence])
        applicationService.createApplication.mockResolvedValue(application)
        ;(firstPageOfApplicationJourney as jest.Mock).mockReturnValue('/first-page')

        await applicationsController.submitOverride()(request, response, next)

        expect(personService.getOffences).toHaveBeenCalledWith(callConfig, person.crn)
        expect(applicationService.createApplication).toHaveBeenCalledWith(callConfig, person.crn, offence)
        expect(request.session.application).toEqual(application)
        expect(firstPageOfApplicationJourney).toHaveBeenCalledWith(application)
        expect(response.redirect).toHaveBeenCalledWith('/first-page')
      },
    )

    it('propagates offence lookup failures without creating a referral', async () => {
      const error = new Error('Offence lookup failed')
      request = createMock<Request>({
        body: { crn: person.crn, overrideReason: 'other', otherDetail: 'Details', overrideManagerName: 'Manager' },
      })
      personService.getOffences.mockRejectedValue(error)

      await expect(applicationsController.submitOverride()(request, response, next)).rejects.toBe(error)
      expect(applicationService.createApplication).not.toHaveBeenCalled()
    })

    it('propagates person lookup failures without fetching offences', async () => {
      const error = new Error('Person lookup failed')
      request = createMock<Request>({
        body: { crn: person.crn, overrideReason: 'other', otherDetail: 'Details', overrideManagerName: 'Manager' },
      })
      personService.findByCrn.mockRejectedValue(error)

      await expect(applicationsController.submitOverride()(request, response, next)).rejects.toBe(error)
      expect(personService.getOffences).not.toHaveBeenCalled()
    })

    it('propagates creation failures without redirecting', async () => {
      const error = new Error('Creation failed')
      request = createMock<Request>({
        body: { crn: person.crn, overrideReason: 'other', otherDetail: 'Details', overrideManagerName: 'Manager' },
      })
      personService.getOffences.mockResolvedValue([activeOffenceFactory.build()])
      applicationService.createApplication.mockRejectedValue(error)

      await expect(applicationsController.submitOverride()(request, response, next)).rejects.toBe(error)
      expect(response.redirect).not.toHaveBeenCalled()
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
      request = createMock<Request>()
      request.body.crn = 'some-crn'
      request.body.offenceId = offences[0].offenceId

      personService.getOffences.mockResolvedValue(offences)
      applicationService.createApplication.mockResolvedValue(application)
    })

    it('creates an application and redirects to the first page of the first step', async () => {
      const firstPage = '/foo/bar'
      ;(firstPageOfApplicationJourney as jest.Mock).mockReturnValue(firstPage)

      const requestHandler = applicationsController.create()

      await requestHandler(request, response, next)

      expect(applicationService.createApplication).toHaveBeenCalledWith(callConfig, 'some-crn', offences[0])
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
