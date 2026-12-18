import referralQuery from './referralQuery'

describe('referralQuery', () => {
  it('returns populated referral values', () => {
    expect(referralQuery({ referredBy: 'FAMA', referralContext: 'eligible' })).toEqual({
      referredBy: 'FAMA',
      referralContext: 'eligible',
    })
  })

  it('omits empty and missing values', () => {
    expect(referralQuery({ referredBy: '', referralContext: '' })).toEqual({})
    expect(referralQuery({})).toEqual({})
  })

  it.each([{ referredBy: ['FAMA', 'other'] }, { referralContext: { nested: 'value' } }])(
    'rejects invalid referral values: %j',
    input => {
      expect(() => referralQuery(input)).toThrow(
        expect.objectContaining({ status: 400, message: 'Invalid referral parameters' }),
      )
    },
  )
})
