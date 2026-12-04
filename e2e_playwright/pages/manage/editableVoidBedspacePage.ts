import { fakerEN_GB as faker } from '@faker-js/faker'
import { VoidBedspace } from '@temporary-accommodation-ui/e2e'
import { BasePage } from '../basePage'

const costCentreOptions = [
  { value: 'HMPPS', label: 'HMPSS' },
  { value: 'SUPPLIER', label: 'Supplier' },
]

export class EditableVoidBedspacePage extends BasePage {
  async enterFormDetails(voidBedspace: VoidBedspace) {
    await this.enterStartDate(voidBedspace.startDate)
    await this.enterEndDate(voidBedspace.endDate)
    voidBedspace.reason = await this.selectOptionAtRandom('What is the reason for this void?', 'Select a reason')
    voidBedspace.costCentre = await this.selectCostCentreAtRandom()
    await this.page.getByLabel('Please provide further details').fill(voidBedspace.notes)
  }

  async enterStartDate(startDate: Date) {
    await this.enterDateIntoGroup('What is the start date?', startDate)
  }

  async enterEndDate(endDate: Date) {
    await this.enterDateIntoGroup('What is the expected end date?', endDate)
  }

  async clearForm() {
    await this.clearDateGroup('What is the start date?')
    await this.clearDateGroup('What is the expected end date?')
    await this.page.getByLabel('Please provide further details').clear()
    await this.clearCostCentre()
  }

  private async selectCostCentreAtRandom(): Promise<string> {
    const choice = faker.helpers.arrayElement(costCentreOptions)
    await this.page.getByLabel(choice.label).check()
    return choice.value
  }

  private async enterDateIntoGroup(groupName: string, date: Date) {
    const dateGroup = this.page.getByRole('group', { name: groupName })
    await dateGroup.getByLabel('Day').fill(date.getDate().toString())
    await dateGroup.getByLabel('Month').fill((date.getMonth() + 1).toString())
    await dateGroup.getByLabel('Year').fill(date.getFullYear().toString())
  }

  private async clearDateGroup(groupName: string) {
    const dateGroup = this.page.getByRole('group', { name: groupName })
    await dateGroup.getByLabel('Day').clear()
    await dateGroup.getByLabel('Month').clear()
    await dateGroup.getByLabel('Year').clear()
  }

  private async clearCostCentre() {
    const radios = this.page.locator('input[type="radio"][name="costCentre"]')
    await radios.evaluateAll(elements =>
      elements.forEach(element => {
        ;(element as HTMLInputElement).checked = false
      }),
    )
  }
}
