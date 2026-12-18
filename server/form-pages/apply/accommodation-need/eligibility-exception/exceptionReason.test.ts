import { applicationFactory, restrictedPersonFactory } from '../../../../testutils/factories'
import { fullPersonFactory } from '../../../../testutils/factories/person'
import ExceptionReason, { exceptionReasons } from './exceptionReason'

describe('ExceptionReason', () => {
  const person = fullPersonFactory.build()
  const application = applicationFactory.build({ person })
  const body = { exceptionReason: 'other' as const, otherDetail: 'Details', managerName: 'Manager' }

  it('returns the translated answer and person details', () => {
    const page = new ExceptionReason(body, application)

    expect(page.response()).toEqual({
      'Why are you applying for a CAS3 placement?': exceptionReasons.other,
      'Provide details to support the reasons for requesting this placement': body.otherDetail,
      'Name of your line manager': body.managerName,
      Name: person.name,
      'Date of birth': person.dateOfBirth,
      CRN: person.crn,
      'Prison number': person.nomsNumber,
    })
  })

  it.each([restrictedPersonFactory.build(), { type: 'UnknownPerson' as const, crn: 'A123456' }])(
    'returns only the CRN for a $type',
    restrictedPerson => {
      const page = new ExceptionReason(body, applicationFactory.build({ person: restrictedPerson }))

      expect(page.response()).toEqual({
        'Why are you applying for a CAS3 placement?': exceptionReasons.other,
        'Provide details to support the reasons for requesting this placement': body.otherDetail,
        'Name of your line manager': body.managerName,
        CRN: restrictedPerson.crn,
      })
    },
  )

  it('omits the prison number when it is unavailable', () => {
    const page = new ExceptionReason(body, applicationFactory.build({ person: { ...person, nomsNumber: undefined } }))

    expect(page.response()).not.toHaveProperty('Prison number')
  })

  it('requires an exception reason, details and manager name', () => {
    expect(new ExceptionReason({}, application).errors()).toEqual({
      exceptionReason: 'You must choose a reason',
      otherDetail: 'Enter details about selected reasons',
      managerName: 'Enter senior manager’s name',
    })
    expect(new ExceptionReason(body, application).errors()).toEqual({})
  })

  it.each([
    ['femaleEarlyReferral', exceptionReasons.femaleEarlyReferral],
    ['accommodationChange', exceptionReasons.accommodationChange],
    ['other', exceptionReasons.other],
  ] as const)('selects and translates the %s reason', (reason, label) => {
    const page = new ExceptionReason({ ...body, exceptionReason: reason }, application)

    expect(page.items().filter(item => item.checked)).toEqual([{ value: reason, text: label, checked: true }])
    expect(page.response()['Why are you applying for a CAS3 placement?']).toEqual(label)
  })

  it('does not select a reason when the answer is absent', () => {
    expect(new ExceptionReason({}, application).items().filter(item => item.checked)).toEqual([])
  })

  it('returns to the dashboard and ends the task', () => {
    const page = new ExceptionReason(body, application)
    expect(page.previous()).toBe('dashboard')
    expect(page.next()).toBe('')
  })
})
