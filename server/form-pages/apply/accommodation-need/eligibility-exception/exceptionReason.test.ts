import { applicationFactory } from '../../../../testutils/factories'
import ExceptionReason, { exceptionReasons } from './exceptionReason'

describe('ExceptionReason', () => {
  const application = applicationFactory.build()
  const body = { exceptionReason: 'other' as const, otherDetail: 'Details', managerName: 'Manager' }

  it('returns only the translated answers entered by the user', () => {
    const page = new ExceptionReason(body, application)

    expect(page.response()).toEqual({
      'Why are you applying for a CAS3 placement?': exceptionReasons.other,
      'Provide details to support the reasons for requesting this placement': body.otherDetail,
      'Name of your line manager': body.managerName,
    })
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
