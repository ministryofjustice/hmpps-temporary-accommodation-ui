import { Given, Then } from '@badeball/cypress-cucumber-preprocessor'
import Page from '../../../../cypress_shared/pages/page'
import BookingArrivalNewPage from '../../../../cypress_shared/pages/temporary-accommodation/manage/bookingArrivalNew'
import BookingShowPage from '../../../../cypress_shared/pages/temporary-accommodation/manage/bookingShow'
import { cas3ArrivalFactory, cas3BookingFactory, newArrivalFactory } from '../../../../server/testutils/factories'

Given('I mark the booking as arrived', () => {
  cy.then(function _() {
    const bookingShowPage = Page.verifyOnPage(BookingShowPage, this.premises, this.bedspace, this.booking)
    bookingShowPage.clickMarkArrivedBookingButton()

    const newArrival = newArrivalFactory.build({ expectedDepartureDate: this.booking.departureDate })
    const arrival = cas3ArrivalFactory.build({
      ...newArrival,
    })

    const bookingArrivalPage = Page.verifyOnPage(BookingArrivalNewPage, this.premises, this.bedspace, this.booking)
    bookingArrivalPage.shouldShowBookingDetails()
    bookingArrivalPage.completeForm(newArrival)

    const arrivedBooking = cas3BookingFactory.build({
      ...this.booking,
      status: 'arrived',
      arrivalDate: newArrival.arrivalDate,
      departureDate: newArrival.expectedDepartureDate,
      arrival,
    })

    cy.wrap(arrivedBooking).as('booking')
    this.historicBookings.push(arrivedBooking)
  })
})

Given('I attempt to mark the booking as arrived with required details missing', () => {
  cy.then(function _() {
    const bookingShowPage = Page.verifyOnPage(BookingShowPage, this.premises, this.bedspace, this.booking)
    bookingShowPage.clickMarkArrivedBookingButton()

    const bookingArrivalPage = Page.verifyOnPage(BookingArrivalNewPage, this.premises, this.bedspace, this.booking)
    bookingArrivalPage.clearForm()
    bookingArrivalPage.clickSubmit()
  })
})

Then('I should see a list of the problems encountered marking the booking as arrived', () => {
  cy.then(function _() {
    const page = Page.verifyOnPage(BookingArrivalNewPage, this.premises, this.bedspace, this.booking)
    page.shouldShowErrorMessagesForFields(['arrivalDate', 'expectedDepartureDate'])

    page.clickBack()
  })
})
