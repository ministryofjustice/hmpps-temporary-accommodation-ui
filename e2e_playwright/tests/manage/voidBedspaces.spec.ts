import { test } from '../../test'
import { getBedspace, getVoidBedspace, propertyId } from '../../utils/manage'
import { signIn } from '../../steps/signIn'
import {
  attemptCreateConflictingVoidBedspace,
  attemptCreateVoidBedspaceWithMissingDetails,
  attemptEditVoidBedspaceWithMissingDetails,
  cancelVoidBedspace,
  createBedspaceForExistingProperty,
  createVoidBedspace,
  editVoidBedspace,
} from '../../steps/manage'

test('Create a void booking', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
})

test('Show validation errors when void booking details are missing', async ({ page, assessor }) => {
  const bedspace = getBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await attemptCreateVoidBedspaceWithMissingDetails(page, bedspace)
})

test('Show an error when creating a conflicting void booking', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await attemptCreateConflictingVoidBedspace(page, bedspace, voidBedspace)
})

test('Edit a void booking', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()
  const updatedVoidBedspace = getVoidBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await editVoidBedspace(page, bedspace, updatedVoidBedspace)
})

test('Show validation errors when editing a void booking with missing details', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await attemptEditVoidBedspaceWithMissingDetails(page, bedspace)
})

test('Cancel a void booking', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  const voidBedspace = getVoidBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await createVoidBedspace(page, bedspace, voidBedspace)
  await cancelVoidBedspace(page, bedspace, voidBedspace, 'Cancelled due to maintenance')
})
