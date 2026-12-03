import { fakerEN_GB as faker } from '@faker-js/faker'
import { ActiveOffence, FullPerson, Person } from '@approved-premises/api'
import { activeOffenceFactory, personFactory } from '../../server/testutils/factories'
import { DateFormats } from '../../server/utils/dateUtils'

import rawApplicationData from '../../cypress_shared/fixtures/applicationData.json'
import devOffencesData from '../../cypress_shared/fixtures/offences-dev.json'
import devPersonData from '../../cypress_shared/fixtures/person-dev.json'

export const person: Person = personFactory.build(devPersonData as Partial<FullPerson>)

export const offences: Array<ActiveOffence> = devOffencesData.map(offenceData =>
  activeOffenceFactory.build({ ...offenceData, convictionId: Number(offenceData.convictionId) }),
)

export const pdu = {
  id: '3fa6a349-5f48-4c42-8d96-938bda727c35',
  name: 'Suffolk',
}

const releaseDate = faker.date.soon({ days: 60 })
const accommodationRequiredFromDate = faker.date.soon({ days: 5, refDate: releaseDate })

export const eligibilityDates = {
  releaseDate: {
    iso: DateFormats.dateObjToIsoDate(releaseDate),
    year: releaseDate.getFullYear().toString(),
    month: (releaseDate.getMonth() + 1).toString(),
    day: releaseDate.getDate().toString(),
  },
  accommodationRequiredFromDate: {
    iso: DateFormats.dateObjToIsoDate(accommodationRequiredFromDate),
    year: accommodationRequiredFromDate.getFullYear().toString(),
    month: (accommodationRequiredFromDate.getMonth() + 1).toString(),
    day: accommodationRequiredFromDate.getDate().toString(),
  },
}

export const buildApplicationData = () => {
  const applicationData = JSON.parse(JSON.stringify(rawApplicationData)) as typeof rawApplicationData

  applicationData['contact-details']['practitioner-pdu'] = pdu
  applicationData['contact-details']['probation-practitioner'].pdu = pdu

  applicationData.eligibility = {
    ...applicationData.eligibility,
    'release-date': {
      releaseDate: eligibilityDates.releaseDate.iso,
      'releaseDate-year': eligibilityDates.releaseDate.year,
      'releaseDate-month': eligibilityDates.releaseDate.month,
      'releaseDate-day': eligibilityDates.releaseDate.day,
    },
    'accommodation-required-from-date': {
      accommodationRequiredFromDate: eligibilityDates.accommodationRequiredFromDate.iso,
      'accommodationRequiredFromDate-year': eligibilityDates.accommodationRequiredFromDate.year,
      'accommodationRequiredFromDate-month': eligibilityDates.accommodationRequiredFromDate.month,
      'accommodationRequiredFromDate-day': eligibilityDates.accommodationRequiredFromDate.day,
    },
  }

  return applicationData
}

export type ApplicationData = ReturnType<typeof buildApplicationData>
