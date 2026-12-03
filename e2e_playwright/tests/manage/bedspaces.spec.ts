import { test } from '../../test'
import { bedspaceId, bookedBedspaceId, getBedspace, getProperty, propertyId } from '../../utils/manage'
import { signIn } from '../../steps/signIn'
import {
  archiveBedspace,
  assertArchiveFailure,
  cancelArchiveBedspace,
  cancelUnarchiveBedspace,
  createBedspace,
  createBedspaceForExistingProperty,
  createProperty,
  editBedspaceForExistingProperty,
  searchForExistingBedspace,
  unarchiveBedspace,
  viewExistingBedspace,
  visitListPropertiesPage,
} from '../../steps/manage'

test('Create a bedspace', async ({ page, assessor }) => {
  const property = getProperty()
  const bedspace = getBedspace()

  await signIn(page, assessor)
  await visitListPropertiesPage(page)
  await createProperty(page, property)
  await createBedspace(page, property, bedspace)
})

test('Show a bedspace', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await viewExistingBedspace(page, propertyId, bedspaceId)
})

test('Search for a bedspace', async ({ page, assessor }) => {
  const bedspace = getBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await searchForExistingBedspace(page, propertyId, bedspace.reference)
})

test('Edit a bedspace', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  const updatedBedspace = getBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await editBedspaceForExistingProperty(page, bedspace, updatedBedspace)
})

test('Archive a bedspace', async ({ page, assessor }) => {
  const bedspace = getBedspace()

  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await archiveBedspace(page, bedspace)
})

test('Cancel archive of a bedspace', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)

  const archiveDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
  await archiveBedspace(page, bedspace, { date: archiveDate })
  await cancelArchiveBedspace(page, bedspace, { date: archiveDate })
})

test('Cannot archive a bedspace with blocking booking/void', async ({ page, assessor }) => {
  await signIn(page, assessor)
  await assertArchiveFailure(page, bookedBedspaceId)
})

test('Unarchive a bedspace', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await archiveBedspace(page, bedspace)
  await unarchiveBedspace(page, bedspace)
})

test('Cancel unarchive a bedspace', async ({ page, assessor }) => {
  const bedspace = getBedspace()
  await signIn(page, assessor)
  await createBedspaceForExistingProperty(page, propertyId, bedspace)
  await archiveBedspace(page, bedspace)

  const unarchiveDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
  await unarchiveBedspace(page, bedspace, { date: unarchiveDate })
  await cancelUnarchiveBedspace(page, bedspace, { date: unarchiveDate })
})
