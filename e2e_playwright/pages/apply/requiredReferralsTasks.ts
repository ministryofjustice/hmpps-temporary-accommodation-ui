import { ApplicationData } from '../../utils/apply'
import { ApplyFormPage } from './applyFormPage'

export class AccommodationReferralDetailsTask extends ApplyFormPage {
  async complete(data: ApplicationData) {
    const d = data['accommodation-referral-details']

    const { dtrSubmitted } = d['dtr-submitted']
    await this.checkRadio('dtrSubmitted', dtrSubmitted)
    await this.clickSubmitButton()

    if (dtrSubmitted === 'yes') {
      const dtrDetails = d['dtr-details']
      await this.fillDate('date', {
        day: dtrDetails['date-day'],
        month: dtrDetails['date-month'],
        year: dtrDetails['date-year'],
      })
      await this.fillField('reference', dtrDetails.reference)
      await this.selectOption('localAuthorityAreaName', dtrDetails.localAuthorityAreaName)
      await this.checkRadio('dutyToReferOutcome', dtrDetails.dutyToReferOutcome)
      await this.clickSubmitButton()
    }

    await this.checkRadio('crsSubmitted', d['crs-submitted'].crsSubmitted)
    await this.clickSubmitButton()

    await this.checkYesNoWithDetail('otherOptions', d['other-accommodation-options'])
    await this.clickSubmitButton()
  }
}
