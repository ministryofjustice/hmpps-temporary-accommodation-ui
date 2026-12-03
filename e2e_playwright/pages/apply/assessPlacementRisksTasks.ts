import { ApplicationData } from '../../utils/apply'
import { ApplyFormPage } from './applyFormPage'

export class LicenceConditionsTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['licence-conditions']['additional-licence-conditions']
    await this.checkCheckboxesWithDetails('conditions', d.conditions, d)
    await this.clickSubmitButton()
  }
}

export class PrisonInformationTask extends ApplyFormPage {
  async complete() {
    await this.clickSubmitButton()
    await this.clickSubmitButton()
  }
}

export class PlacementConsiderationsTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['placement-considerations']

    const accommodationSharing = d['accommodation-sharing']
    await this.checkRadio('accommodationSharing', accommodationSharing.accommodationSharing)
    if (accommodationSharing.accommodationSharing === 'yes') {
      await this.fillField('accommodationSharingYesDetail', accommodationSharing.accommodationSharingYesDetail)
    }
    if (accommodationSharing.accommodationSharing === 'no') {
      await this.fillField('accommodationSharingNoDetail', accommodationSharing.accommodationSharingNoDetail)
    }
    await this.checkRadio('higherRisk', accommodationSharing.higherRisk)
    if (accommodationSharing.higherRisk === 'yes') {
      await this.fillField('higherRiskDetail', accommodationSharing.higherRiskDetail)
    }
    await this.clickSubmitButton()

    await this.fillField('support', d.cooperation.support)
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('concerns', d['anti-social-behaviour'])
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('substanceMisuse', d['substance-misuse'])
    await this.clickSubmitButton()

    const roshLevel = d['rosh-level']
    await this.fillField('riskToChildren', roshLevel.riskToChildren)
    await this.fillField('riskToPublic', roshLevel.riskToPublic)
    await this.fillField('riskToKnownAdult', roshLevel.riskToKnownAdult)
    await this.fillField('riskToStaff', roshLevel.riskToStaff)
    await this.checkRadio('riskToSelfConcerns', roshLevel.riskToSelfConcerns)
    await this.fillField('riskToSelf', roshLevel.riskToSelf)
    await this.checkRadio('safetyPlanCompleted', roshLevel.safetyPlanCompleted)
    await this.clickSubmitButton()


    const riskManagementTextAreas = await this.page.locator('textarea[name^="riskManagementAnswers"]').all()
    for (const textarea of riskManagementTextAreas) {
      // eslint-disable-next-line no-await-in-loop
      const existingValue = await textarea.inputValue()
      // eslint-disable-next-line no-await-in-loop
      await textarea.fill(existingValue ? `${existingValue}. With an extra comment` : 'Some risk management detail')
    }
    await this.clickSubmitButton()
  }
}

export class ApprovalsForSpecificRisksTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    await this.checkYesNoWithDetail('approvals', data['approvals-for-specific-risks']['approvals-for-specific-risks'])
    await this.clickSubmitButton()
  }
}

export class BehaviourInCasTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['behaviour-in-cas']

    await this.checkRadio('previousStays', d['previous-stays'].previousStays)
    await this.clickSubmitButton()

    const previousStaysDetails = d['previous-stays-details']
    await this.checkCheckboxesWithDetails(
      'accommodationTypes',
      previousStaysDetails.accommodationTypes,
      previousStaysDetails,
    )
    await this.clickSubmitButton()
  }
}
