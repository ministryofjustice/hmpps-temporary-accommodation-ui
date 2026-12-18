import createError from 'http-errors'

export default function referralQuery(input: { referredBy?: unknown; referralContext?: unknown }): {
  referredBy?: string
  referralContext?: string
} {
  const { referredBy, referralContext } = input

  if (
    (referredBy !== undefined && typeof referredBy !== 'string') ||
    (referralContext !== undefined && typeof referralContext !== 'string')
  ) {
    throw createError(400, 'Invalid referral parameters')
  }

  return {
    ...(typeof referredBy === 'string' && referredBy ? { referredBy } : {}),
    ...(typeof referralContext === 'string' && referralContext ? { referralContext } : {}),
  }
}
