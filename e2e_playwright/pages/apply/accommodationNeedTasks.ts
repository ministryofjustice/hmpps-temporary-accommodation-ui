import { ApplicationData } from '../../utils/apply'
import { ApplyFormPage } from './applyFormPage'

export class OffenceAndBehaviourSummaryTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['offence-and-behaviour-summary']

    await this.checkRadio('historyOfSexualOffence', d['history-of-sexual-offence'].historyOfSexualOffence)
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('concerningSexualBehaviour', d['concerning-sexual-behaviour'])
    await this.clickSubmitButton()

    await this.checkRadio('historyOfArsonOffence', d['history-of-arson-offence'].historyOfArsonOffence)
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('concerningArsonBehaviour', d['concerning-arson-behaviour'])
    await this.clickSubmitButton()
  }
}

export class SentenceInformationTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['sentence-information']

    await this.fillField('summary', d['offending-summary'].summary)
    await this.clickSubmitButton()

    await this.checkRadio('sentenceType', d['sentence-type'].sentenceType)
    await this.clickSubmitButton()

    const sentenceLength = d['sentence-length'] as Record<string, string>
    for (const field of ['years', 'months', 'weeks', 'days']) {
      if (sentenceLength[field]) {
        // eslint-disable-next-line no-await-in-loop
        await this.fillField(field, sentenceLength[field])
      }
    }
    await this.clickSubmitButton()

    const sentenceExpiry = d['sentence-expiry']
    await this.fillDate('sentenceExpiryDate', {
      day: sentenceExpiry['sentenceExpiryDate-day'],
      month: sentenceExpiry['sentenceExpiryDate-month'],
      year: sentenceExpiry['sentenceExpiryDate-year'],
    })
    await this.clickSubmitButton()

    const releaseType = d['release-type'] as unknown as Record<string, string> & { releaseTypes: Array<string> }
    for (const releaseTypeKey of releaseType.releaseTypes) {
      // eslint-disable-next-line no-await-in-loop
      await this.checkCheckbox('releaseTypes', releaseTypeKey)
    }
    for (const releaseTypeKey of releaseType.releaseTypes) {
      // eslint-disable-next-line no-await-in-loop
      await this.fillDate(`${releaseTypeKey}StartDate`, {
        day: releaseType[`${releaseTypeKey}StartDate-day`],
        month: releaseType[`${releaseTypeKey}StartDate-month`],
        year: releaseType[`${releaseTypeKey}StartDate-year`],
      })
      // eslint-disable-next-line no-await-in-loop
      await this.fillDate(`${releaseTypeKey}EndDate`, {
        day: releaseType[`${releaseTypeKey}EndDate-day`],
        month: releaseType[`${releaseTypeKey}EndDate-month`],
        year: releaseType[`${releaseTypeKey}EndDate-year`],
      })
    }
    await this.clickSubmitButton()
  }
}

export class ContactDetailsTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['contact-details']

    await this.completeProbationPractitioner(d)

    const backupContact = d['backup-contact']
    await this.fillField('name', backupContact.name)
    await this.fillField('phone', backupContact.phone)
    await this.fillField('email', backupContact.email)
    await this.clickSubmitButton()

    await this.fillField('phone', d['pop-phone-number'].phone)
    await this.clickSubmitButton()
  }

  private async completeProbationPractitioner(d: ApplicationData['contact-details']) {
    await this.page.getByRole('link', { name: /(Change Name|Enter a name)/ }).click()
    await this.fillFieldByLabel('What’s your name?', d['practitioner-name'].name)
    await this.clickSubmitButton()

    await this.page.getByRole('link', { name: /(Change Email address|Enter an email address)/ }).click()
    await this.fillFieldByLabel('What’s your email address?', d['practitioner-email'].email)
    await this.clickSubmitButton()

    await this.page.getByRole('link', { name: /(Change Phone number|Enter a phone number)/ }).click()
    await this.fillFieldByLabel('What’s your phone number?', d['practitioner-phone'].phone)
    await this.clickSubmitButton()

    const pduName = d['practitioner-pdu'].name
    await this.page.getByRole('link', { name: /(Change PDU|Enter a PDU)/ }).click()
    await this.selectAutocompleteOptionByLabel('What’s your PDU (Probation Delivery Unit)?', pduName)
    await this.clickSubmitButton()

    await this.clickSubmitButton()
  }
}

export class EligibilityTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data.eligibility

    await this.checkRadio('reason', d['eligibility-reason'].reason)
    await this.clickSubmitButton()

    const releaseDate = d['release-date']
    await this.fillDate('releaseDate', {
      day: releaseDate['releaseDate-day'],
      month: releaseDate['releaseDate-month'],
      year: releaseDate['releaseDate-year'],
    })
    await this.clickSubmitButton()

    const accommodationRequiredFromDate = d['accommodation-required-from-date']
    await this.fillDate('accommodationRequiredFromDate', {
      day: accommodationRequiredFromDate['accommodationRequiredFromDate-day'],
      month: accommodationRequiredFromDate['accommodationRequiredFromDate-month'],
      year: accommodationRequiredFromDate['accommodationRequiredFromDate-year'],
    })
    await this.clickSubmitButton()
  }
}

export class ConsentTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    await this.checkRadio('consentGiven', data.consent['consent-given'].consentGiven)
    await this.clickSubmitButton()
  }
}

export class PlacementLocationTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['placement-location']

    await this.checkRadio('alternativeRegion', d['alternative-region'].alternativeRegion)
    await this.clickSubmitButton()

    const alternativePdu = d['alternative-pdu']
    await this.checkRadio('alternativePdu', alternativePdu.alternativePdu)
    if (alternativePdu.alternativePdu === 'yes') {
      await this.selectAutocompleteOptionByLabel('Enter a PDU in', alternativePdu.pduName)
    }
    await this.clickSubmitButton()

    await this.fillField('reason', d['alternative-pdu-reason'].reason)
    await this.clickSubmitButton()
  }
}
