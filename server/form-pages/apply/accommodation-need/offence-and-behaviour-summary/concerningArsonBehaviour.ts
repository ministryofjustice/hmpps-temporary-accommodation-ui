import { TemporaryAccommodationApplication as Application } from '@approved-premises/api'
import type { TaskListErrors, TasklistPage, YesOrNo } from '@approved-premises/ui'
import { Page } from '../../../utils/decorators'
import { personName } from '../../../../utils/personUtils'
import { BodyWithYesOrNoWithDetail, yesOrNoResponseWithDetail } from '../../../utils'

type ConcerningArsonBehaviourBody = {
  concerningArsonBehaviour: YesOrNo
  concerningArsonBehaviourDetail: string
}

@Page({
  name: 'concerning-arson-behaviour',
  bodyProperties: ['concerningArsonBehaviour', 'concerningArsonBehaviourDetail'],
})
export default class ConcerningArsonBehaviour implements TasklistPage {
  title: string

  htmlDocumentTitle = 'Does the person pose an arson risk?'

  constructor(
    readonly body: Partial<ConcerningArsonBehaviourBody>,
    readonly application: Application,
  ) {
    this.title = `Does ${personName(application.person)} pose an arson risk?`
  }

  response() {
    return {
      [this.htmlDocumentTitle]: yesOrNoResponseWithDetail(
        'concerningArsonBehaviour',
        this.body as BodyWithYesOrNoWithDetail<'concerningArsonBehaviour'>,
      ),
    }
  }

  previous() {
    return 'history-of-arson-offence'
  }

  next() {
    return ''
  }

  errors() {
    const errors: TaskListErrors<this> = {}

    if (!this.body.concerningArsonBehaviour) {
      errors.concerningArsonBehaviour = 'Select yes if the person poses an arson risk'
    }
    if (this.body.concerningArsonBehaviour === 'yes' && !this.body.concerningArsonBehaviourDetail) {
      errors.concerningArsonBehaviourDetail = "Enter details about the person's behaviour around arson"
    }

    return errors
  }
}
