import { ListPage, TaskListPage } from '../../../cypress_shared/pages/apply'

import Page from '../../../cypress_shared/pages/page'
import { setupTestUser } from '../../../cypress_shared/utils/setupTestUser'
import { applicationFactory, risksFactory, tierEnvelopeFactory } from '../../../server/testutils/factories'
import { mapApiPersonRisksForUi } from '../../../server/utils/utils'

context('Application Page', () => {
  beforeEach(() => {
    cy.task('reset')
    setupTestUser('referrer')
  })

  it('navigates back from the show application page to the list applications page', () => {
    // Given there are applications in the database
    const inProgressApplications = applicationFactory.buildList(3, { status: 'inProgress' })
    const firstApplication = inProgressApplications[0]

    cy.task('stubApplications', inProgressApplications)
    cy.task('stubApplicationGet', { application: firstApplication })
    cy.task('stubPersonRisks', { person: firstApplication.person, risks: risksFactory.build() })

    // Given I am signed in
    cy.signIn()

    // When I visit the application show page
    const page = TaskListPage.visit(firstApplication)

    // And I click the back link
    page.clickBack()

    // Then I navigate to the list application page
    Page.verifyOnPage(ListPage, inProgressApplications, [], [])
  })

  it('shows live risk information rather than the risks captured when the application was created', () => {
    // Given there is an application whose risks could not be retrieved when it was created
    const application = applicationFactory.build({ status: 'inProgress', risks: risksFactory.error().build() })

    cy.task('stubApplications', [application])
    cy.task('stubApplicationGet', { application })

    // And the person's risks can now be retrieved
    const liveRisks = risksFactory.retrived().build({
      crn: application.person.crn,
      tier: tierEnvelopeFactory.build({ status: 'retrieved', value: { level: 'A3' } }),
    })
    cy.task('stubPersonRisks', { person: application.person, risks: liveRisks })

    // And I am signed in
    cy.signIn()

    // When I visit the application show page
    const page = TaskListPage.visit(application)

    // Then I should see the live risks
    page.shouldShowRiskWidgets(mapApiPersonRisksForUi(liveRisks))
  })
})
