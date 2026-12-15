import { fakerEN_GB as faker } from '@faker-js/faker'
import { Factory } from 'fishery'

import type { TierDto } from '@approved-premises/api'
import { DateFormats } from '../../utils/dateUtils'
import { TierLetter, TierNumber } from '../../@types/ui'

export default Factory.define<TierDto>(() => ({
  tierScore: `${faker.helpers.arrayElement<TierLetter>(['A', 'B', 'C', 'D'])}${faker.helpers.arrayElement<TierNumber>(['1', '2', '3', '4'])}`,
  calculationDate: DateFormats.dateObjToIsoDateTime(faker.date.past()),
  version: 'V3',
}))
