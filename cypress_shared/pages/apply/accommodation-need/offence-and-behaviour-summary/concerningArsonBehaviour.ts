import type { TemporaryAccommodationApplication } from '@approved-premises/api'
import paths from '../../../../../server/paths/apply'
import ApplyPage from '../../applyPage'
import { personName } from '../../../../../server/utils/personUtils'

export default class ConcerningArsonBehaviourPage extends ApplyPage {
  constructor(application: TemporaryAccommodationApplication) {
    super(
      `Does ${personName(application.person)} pose an arson risk?`,
      application,
      'offence-and-behaviour-summary',
      'concerning-arson-behaviour',
      paths.applications.show({
        id: application.id,
      }),
    )
  }

  completeForm() {
    this.completeYesNoInputWithDetailFromPageBody('concerningArsonBehaviour')
  }
}
