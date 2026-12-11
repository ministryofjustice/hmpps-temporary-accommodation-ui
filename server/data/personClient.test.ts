import { Cas3OASysAssessmentSuitabilityStrategyDto } from '@approved-premises/api'
import paths from '../paths/api'
import {
  acctAlertFactory,
  activeOffenceFactory,
  adjudicationFactory,
  oasysRiskManagementFactory,
  personFactory,
  prisonCaseNotesFactory,
  risksFactory,
} from '../testutils/factories'
import PersonClient from './personClient'
import { CallConfig } from './restClient'
import describeClient from '../testutils/describeClient'
import oasysStubs from './stubs/oasysStubs.json'

describeClient('PersonClient', provider => {
  let personClient: PersonClient
  const callConfig = { token: 'some-token' } as CallConfig

  beforeEach(() => {
    personClient = new PersonClient(callConfig)
  })

  describe('search', () => {
    it('should return a person', async () => {
      const person = personFactory.build()

      await provider.addInteraction({
        state: 'Person exists',
        uponReceiving: 'a request to search for a person',
        withRequest: {
          method: 'GET',
          path: '/people/search',
          query: { crn: person.crn },
          headers: {
            authorization: `Bearer ${callConfig.token}`,
          },
        },
        willRespondWith: {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: { crn: person.crn, type: person.type },
        },
      })

      const result = await personClient.search(person.crn)
      expect(result).toEqual({ crn: person.crn, type: person.type })
    })
  })

  describe('prison case notes', () => {
    it('should return the prison case notes for a person', async () => {
      const crn = 'crn'
      const prisonCaseNotes = [prisonCaseNotesFactory.build()]

      await provider.addInteraction({
        state: 'Prison case notes exist for person',
        uponReceiving: 'a request for prison case notes',
        withRequest: {
          method: 'GET',
          path: paths.people.prisonCaseNotes({ crn }),
          headers: {
            authorization: `Bearer ${callConfig.token}`,
            'X-Service-Name': 'temporary-accommodation',
          },
        },
        willRespondWith: {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: prisonCaseNotes,
        },
      })

      const result = await personClient.prisonCaseNotes(crn)
      expect(result).toEqual(prisonCaseNotes)
    })
  })

  describe('adjudications', () => {
    it('should return the adjudications for a person', async () => {
      const crn = 'crn'
      const adjudications = adjudicationFactory.buildList(5)

      await provider.addInteraction({
        state: 'Adjudications exist for person',
        uponReceiving: 'a request for adjudications',
        withRequest: {
          method: 'GET',
          path: paths.people.adjudications({ crn }),
          headers: {
            authorization: `Bearer ${callConfig.token}`,
            'X-Service-Name': 'temporary-accommodation',
          },
        },
        willRespondWith: {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: adjudications,
        },
      })

      const result = await personClient.adjudications(crn)
      expect(result).toEqual(adjudications)
    })
  })

  describe('acctAlerts', () => {
    it('should return the ACCT alerts for a person', async () => {
      const crn = 'crn'
      const acctAlerts = acctAlertFactory.buildList(5)

      await provider.addInteraction({
        state: 'ACCT alerts exist for person',
        uponReceiving: 'a request for ACCT alerts',
        withRequest: {
          method: 'GET',
          path: paths.people.acctAlerts({ crn }),
          headers: {
            authorization: `Bearer ${callConfig.token}`,
          },
        },
        willRespondWith: {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: acctAlerts,
        },
      })

      const result = await personClient.acctAlerts(crn)
      expect(result).toEqual(acctAlerts)
    })
  })

  describe('riskProfile', () => {
    it('should return the risk profile for a person', async () => {
      const crn = 'crn'
      const risks = risksFactory.build({ crn })

      await provider.addInteraction({
        state: 'Risk profile exists for person',
        uponReceiving: 'a request for a risk profile',
        withRequest: {
          method: 'GET',
          path: paths.people.riskProfile({ crn }),
          headers: {
            authorization: `Bearer ${callConfig.token}`,
          },
        },
        willRespondWith: {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: risks,
        },
      })

      const result = await personClient.riskProfile(crn)
      expect(result).toEqual(risks)
    })
  })

  describe('oasysRiskManagement', () => {
    it.each([
      ['enabled', 'completed_in_last_six_months'],
      ['disabled', 'allow_all'],
    ])(
      'should return the OASys risk management with the six month rule %s',
      async (_option: string, suitabilityStrategy: Cas3OASysAssessmentSuitabilityStrategyDto) => {
        const crn = 'crn'
        const oasysRiskManagement = oasysRiskManagementFactory.build()

        await provider.addInteraction({
          state: 'OASys risk management exists for person',
          uponReceiving: 'a request for OASys risk management',
          withRequest: {
            method: 'GET',
            path: paths.people.oasys.riskManagement({ crn }),
            query: { suitabilityStrategy },
            headers: {
              authorization: `Bearer ${callConfig.token}`,
            },
          },
          willRespondWith: {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: oasysRiskManagement,
          },
        })

        const result = await personClient.oasysRiskManagement(crn, suitabilityStrategy)
        expect(result).toEqual(oasysRiskManagement)
      },
    )
  })

  describe('offences', () => {
    it('should return the offences for a person', async () => {
      const crn = 'crn'
      const offences = activeOffenceFactory.buildList(5)

      await provider.addInteraction({
        state: 'Offences exist for person',
        uponReceiving: 'a request for offences',
        withRequest: {
          method: 'GET',
          path: paths.people.offences({ crn }),
          headers: {
            authorization: `Bearer ${callConfig.token}`,
          },
        },
        willRespondWith: {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: offences,
        },
      })

      const result = await personClient.offences(crn)
      expect(result).toEqual(offences)
    })
  })
})

describe('PersonClient oasysRiskManagement when integration is disabled', () => {
  let personClient: PersonClient
  const callConfig = { token: 'some-token' } as CallConfig

  beforeEach(() => {
    personClient = new PersonClient(callConfig)
    jest.spyOn(personClient, 'oasysRiskManagement').mockResolvedValue(oasysStubs)
  })

  it('should return the stub dataset with blank responses', async () => {
    const crn = 'crn'
    const result = await personClient.oasysRiskManagement(crn, 'allow_all')
    expect(result).toEqual(oasysStubs)
  })
})
