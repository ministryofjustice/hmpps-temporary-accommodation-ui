import { test } from '../../test'
import { getBedspace, getVoidBedspace, propertyId } from '../../utils/manage'
import {
  attemptCreateConflictingVoidBedspace,
  attemptCreateVoidBedspaceWithMissingDetails,
  attemptEditVoidBedspaceWithMissingDetails,
  cancelVoidBedspace,
  createBedspaceForExistingProperty,
  createVoidBedspace,
  editVoidBedspace,
} from '../../steps/manage'

test('Create a void booking', async ({ page }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
})

test('Show validation errors when void booking details are missing', async ({ page }) => {
  const bedspace = getBedspace()
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await attemptCreateVoidBedspaceWithMissingDetails(page, bedspace)
})

test('Show an error when creating a conflicting void booking', async ({ page }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await attemptCreateConflictingVoidBedspace(page, bedspace, voidBedspace)
})

test('Edit a void booking', async ({ page }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()
  const updatedVoidBedspace = getVoidBedspace()
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await editVoidBedspace(page, bedspace, updatedVoidBedspace)
})

test('Show validation errors when editing a void booking with missing details', async ({ page }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await attemptEditVoidBedspaceWithMissingDetails(page, bedspace)
})

test('Cancel a void booking', async ({ page }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await cancelVoidBedspace(page, bedspace, voidBedspace, 'Cancelled due to maintenance')
})
