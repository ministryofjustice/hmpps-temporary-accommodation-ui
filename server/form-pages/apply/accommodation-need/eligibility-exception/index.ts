/* istanbul ignore file */

import { Task } from '../../../utils/decorators'
import ExceptionReason from './exceptionReason'

@Task({
  name: 'Eligibility exception',
  actionText: 'Exceptional case',
  slug: 'eligibility-exception',
  pages: [ExceptionReason],
})
export default class EligibilityException {}
