import { TemporaryAccommodationApplication as Application } from '@approved-premises/api'
import type { PageResponse, TaskListErrors } from '@approved-premises/ui'
import { Page } from '../../../utils/decorators'
import TasklistPage from '../../../tasklistPage'
import { isFullPerson } from '../../../../utils/personUtils'

export const exceptionReasons = {
  femaleEarlyReferral: "Women's early referral exception",
  accommodationChange: 'Change in planned accommodation',
  other: 'Other',
} as const

export type ExceptionReasonBodyT = keyof typeof exceptionReasons
type ExceptionReasonBody = {
  exceptionReason: ExceptionReasonBodyT
  otherDetail: string
  managerName: string
}

@Page({
  name: 'eligibility-reason',
  bodyProperties: ['exceptionReason', 'otherDetail', 'managerName'],
})
export default class ExceptionReason implements TasklistPage {
  title: string

  person = this.application.person

  htmlDocumentTitle = 'Eligibility exception for a Transitional accommodation (CAS3) placement'

  constructor(
    readonly body: Partial<ExceptionReasonBody>,
    readonly application: Application,
  ) {
    this.title = this.htmlDocumentTitle
  }

  response(): PageResponse {
    const { person } = this

    return {
      'Why are you applying for a CAS3 placement?': exceptionReasons[this.body.exceptionReason],
      'Provide details to support the reasons for requesting this placement': this.body.otherDetail,
      'Name of your line manager': this.body.managerName,
      CRN: person.crn,
      ...(isFullPerson(person) && {
        Name: person.name,
        'Date of birth': person.dateOfBirth,
        ...('nomsNumber' in person && person.nomsNumber ? { 'Prison number': person.nomsNumber } : {}),
      }),
    }
  }

  previous() {
    return 'dashboard'
  }

  next() {
    return ''
  }

  errors() {
    const errors: TaskListErrors<this> = {}

    if (!this.body.exceptionReason) {
      errors.exceptionReason = 'You must choose a reason'
    }
    if (!this.body.otherDetail) {
      errors.otherDetail = 'Enter details about selected reasons'
    }
    if (!this.body.managerName) {
      errors.managerName = 'Enter senior manager’s name'
    }

    return errors
  }

  items() {
    return Object.entries(exceptionReasons).map(([key, value]) => {
      return {
        value: key,
        text: value,
        checked: this.body.exceptionReason === key,
      }
    })
  }
}
