import { Given, Then } from '@badeball/cypress-cucumber-preprocessor'
import Page from '../../../../cypress_shared/pages/page'
import BookingExtensionNewPage from '../../../../cypress_shared/pages/temporary-accommodation/manage/bookingExtensionNew'
import BookingShowPage from '../../../../cypress_shared/pages/temporary-accommodation/manage/bookingShow'

Given('I attempt to extend the booking with required details missing', () => {
  cy.then(function _() {
    const bookingShowPage = Page.verifyOnPage(BookingShowPage, this.premises, this.bedspace, this.booking)
    bookingShowPage.clickExtendBookingButton()

    const bookingExtensionPage = Page.verifyOnPage(BookingExtensionNewPage, this.premises, this.bedspace, this.booking)
    bookingExtensionPage.clearForm()
    bookingExtensionPage.clickSubmit()
  })
})

Then('I should see a list of the problems encountered extending the booking', () => {
  cy.then(function _() {
    const page = Page.verifyOnPage(BookingExtensionNewPage, this.premises, this.bedspace, this.booking)
    page.shouldShowErrorMessagesForFields(['newDepartureDate'])

    page.clickBack()
  })
})
