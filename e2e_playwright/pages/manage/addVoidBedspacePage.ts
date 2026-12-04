import { Page, expect } from '@playwright/test'
import { EditableVoidBedspacePage } from './editableVoidBedspacePage'

export class AddVoidBedspacePage extends EditableVoidBedspacePage {
  static async initialise(page: Page) {
    await expect(page.locator('h1')).toContainText('Void a bedspace')
    return new AddVoidBedspacePage(page)
  }
}
