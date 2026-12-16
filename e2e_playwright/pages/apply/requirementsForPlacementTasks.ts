import { ApplicationData } from '../../utils/apply'
import { ApplyFormPage } from './applyFormPage'

export class DisabilityCulturalAndSpecificNeedsTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['disability-cultural-and-specific-needs']

    const { needs } = d
    await this.checkCheckboxesWithDetails('needs', needs.needs, needs)
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('propertyAttributesOrAdaptations', d['property-attributes-or-adaptations'])
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('religiousOrCulturalNeeds', d['religious-or-cultural-needs'])
    await this.clickSubmitButton()
  }
}

export class SafeguardingAndSupportTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['safeguarding-and-support']

    await this.checkYesNoWithDetail('concerns', d['safeguarding-and-vulnerability'])
    await this.clickSubmitButton()

    await this.fillField('support', d['support-in-the-community'].support)
    await this.clickSubmitButton()

    await this.fillField('localConnections', d['local-connections'].localConnections)
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('caringResponsibilities', d['caring-responsibilities'])
    await this.clickSubmitButton()
  }
}

export class FoodAllergiesTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    await this.checkYesNoWithDetail('foodAllergies', data['food-allergies']['food-allergies'])
    await this.clickSubmitButton()
  }
}

export class MoveOnPlanTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    await this.fillField('plan', data['move-on-plan']['move-on-plan'].plan)
    await this.clickSubmitButton()
  }
}
