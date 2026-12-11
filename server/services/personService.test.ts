import { createMock } from '@golevelup/ts-jest'
import type { Person } from '@approved-premises/api'

import PersonClient from '../data/personClient'
import { CallConfig } from '../data/restClient'
import {
  acctAlertFactory,
  activeOffenceFactory,
  adjudicationFactory,
  oasysRiskManagementFactory,
  personFactory,
  prisonCaseNotesFactory,
  risksFactory,
} from '../testutils/factories'
import PersonService, { OasysNotFoundError } from './personService'
import { SanitisedError } from '../sanitisedError'
import config from '../config'

jest.mock('../data/personClient.ts')

describe('PersonService', () => {
  const personClient = new PersonClient(null) as jest.Mocked<PersonClient>
  const personClientFactory = jest.fn()

  const service = new PersonService(personClientFactory)

  const callConfig = { token: 'some-token' } as CallConfig

  beforeEach(() => {
    jest.resetAllMocks()
    personClientFactory.mockReturnValue(personClient)
  })

  describe('findByCrn', () => {
    it('on success returns the person given their CRN', async () => {
      const person: Person = personFactory.build()
      personClient.search.mockResolvedValue(person)

      const postedPerson = await service.findByCrn(callConfig, 'crn')

      expect(postedPerson).toEqual(person)

      expect(personClientFactory).toHaveBeenCalledWith(callConfig)
      expect(personClient.search).toHaveBeenCalledWith('crn')
    })
  })

  describe('getOffences', () => {
    it('on success returns the offences for a person given their CRN', async () => {
      const offences = activeOffenceFactory.buildList(2)
      personClient.offences.mockResolvedValue(offences)

      const result = await service.getOffences(callConfig, 'crn')

      expect(result).toEqual(offences)

      expect(personClientFactory).toHaveBeenCalledWith(callConfig)
      expect(personClient.offences).toHaveBeenCalledWith('crn')
    })
  })

  describe('getPrisonCaseNotes', () => {
    it("on success returns the person's prison case notes given their CRN", async () => {
      const prisonCaseNotes = prisonCaseNotesFactory.buildList(3)

      personClient.prisonCaseNotes.mockResolvedValue(prisonCaseNotes)

      const servicePrisonCaseNotes = await service.getPrisonCaseNotes(callConfig, 'crn')

      expect(servicePrisonCaseNotes).toEqual(prisonCaseNotes)

      expect(personClientFactory).toHaveBeenCalledWith(callConfig)
      expect(personClient.prisonCaseNotes).toHaveBeenCalledWith('crn')
    })
  })

  describe('getAdjudications', () => {
    it("on success returns the person's adjudications notes given their CRN", async () => {
      const adjudications = adjudicationFactory.buildList(3)

      personClient.adjudications.mockResolvedValue(adjudications)

      const servicePrisonCaseNotes = await service.getAdjudications(callConfig, 'crn')

      expect(servicePrisonCaseNotes).toEqual(adjudications)

      expect(personClientFactory).toHaveBeenCalledWith(callConfig)
      expect(personClient.adjudications).toHaveBeenCalledWith('crn')
    })
  })

  describe('getAcctAlerts', () => {
    it("on success returns the person's ACCT alerts given their CRN", async () => {
      const acctAlerts = acctAlertFactory.buildList(3)

      personClient.acctAlerts.mockResolvedValue(acctAlerts)

      const result = await service.getAcctAlerts(callConfig, 'crn')

      expect(result).toEqual(acctAlerts)

      expect(personClientFactory).toHaveBeenCalledWith(callConfig)
      expect(personClient.acctAlerts).toHaveBeenCalledWith('crn')
    })
  })

  describe('getRiskProfile', () => {
    it("on success returns the person's risk profile given their CRN", async () => {
      const risks = risksFactory.build()

      personClient.riskProfile.mockResolvedValue(risks)

      const result = await service.getRiskProfile(callConfig, 'crn')

      expect(result).toEqual(risks)

      expect(personClientFactory).toHaveBeenCalledWith(callConfig)
      expect(personClient.riskProfile).toHaveBeenCalledWith('crn')
    })
  })

  describe('getOasysRiskManagement', () => {
    afterAll(() => {
      config.flags.oasysSixMonthRuleDisabled = false
    })

    it("on success returns the person's OASys risk management given their CRN", async () => {
      config.flags.oasysSixMonthRuleDisabled = true

      const oasysRiskManagement = oasysRiskManagementFactory.build()

      personClient.oasysRiskManagement.mockResolvedValue(oasysRiskManagement)

      const serviceOasysRiskManagement = await service.getOasysRiskManagement(callConfig, 'crn')

      expect(serviceOasysRiskManagement).toEqual(oasysRiskManagement)

      expect(personClientFactory).toHaveBeenCalledWith(callConfig)
      expect(personClient.oasysRiskManagement).toHaveBeenCalledWith('crn', 'allow_all')
    })

    it('on 404 it throws an OasysNotFoundError', async () => {
      const err = createMock<SanitisedError>({ data: { status: 404 } })
      personClient.oasysRiskManagement.mockImplementation(() => {
        throw err
      })

      const t = () => service.getOasysRiskManagement(callConfig, 'crn')

      await expect(t).rejects.toThrow(OasysNotFoundError)
      await expect(t).rejects.toThrow(`Oasys record not found for CRN: crn`)
    })

    it('on 500 it throws the error upstream', async () => {
      const err = createMock<SanitisedError>({ data: { status: 500 } })
      personClient.oasysRiskManagement.mockImplementation(() => {
        throw err
      })

      try {
        await service.getOasysRiskManagement(callConfig, 'crn')
      } catch (e) {
        expect(e).toEqual(err)
      }
    })

    it('on generic error it throws the error upstream', async () => {
      const genericError = new Error()
      personClient.oasysRiskManagement.mockImplementation(() => {
        throw genericError
      })

      await expect(() => service.getOasysRiskManagement(callConfig, 'crn')).rejects.toThrow(Error)
    })
  })
})
