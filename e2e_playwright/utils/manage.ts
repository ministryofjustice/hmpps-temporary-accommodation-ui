import { Bedspace, Property, VoidBedspace } from '@temporary-accommodation-ui/e2e'
import { fakerEN_GB as faker } from '@faker-js/faker'

export const propertyId = 'f608aea9-52e8-4da0-ae33-f6b484de4dd7'
export const bedspaceId = 'f8455920-b835-4e67-bf10-4f89c538c60f'
export const bookedBedspacePropertyId = '81a314a6-1d99-4f07-b55e-346e85f5b258'
export const bookedBedspaceId = '3c7170a3-76a7-4e93-8d66-de17365b148a'
export const bookingPersonCrn = 'X371199'

export function getProperty(): Property {
  return {
    name: `${faker.word.adjective()} ${faker.word.adverb()} ${faker.word.noun()}`,
    addressLine1: faker.location.streetAddress(),
    addressLine2: faker.location.secondaryAddress(),
    town: faker.location.city(),
    postcode: faker.location.zipCode(),
    notes: faker.lorem.lines(5),
    turnaroundWorkingDayCount: faker.number.int({ min: 1, max: 5 }),
    localAuthority: undefined,
    probationRegion: undefined,
    pdu: undefined,
    propertyAttributesValues: [],
    status: 'online',
  }
}

export function getBedspace(): Bedspace {
  return {
    reference: `Bedspace ${faker.string.alphanumeric({ length: 10, casing: 'upper' })}`,
    startDate: new Date(),
    details: [],
    additionalDetails: faker.lorem.sentences(5),
  }
}

export function getVoidBedspace(): VoidBedspace {
  const startDate = new Date()
  const endDate = new Date(startDate.getTime() + 2 * 24 * 60 * 60 * 1000)

  return {
    startDate,
    endDate,
    costCentre: undefined,
    reason: undefined,
    notes: faker.lorem.sentences(3),
  }
}
