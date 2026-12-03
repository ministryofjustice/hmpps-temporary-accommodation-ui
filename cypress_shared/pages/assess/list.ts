import { Cas3Assessment as Assessment, Cas3AssessmentSummary as AssessmentSummary } from '../../../server/@types/shared'
import paths from '../../../server/paths/temporary-accommodation/manage'
import { statusName } from '../../../server/utils/assessmentStatusUtils'
import { DateFormats } from '../../../server/utils/dateUtils'
import { isFullPerson, personName } from '../../../server/utils/personUtils'
import Page from '../page'
import type { AssessmentSearchApiStatus } from '../../../server/@types/ui'
import { supportLink } from '../../../server/utils/phaseBannerUtils'
import { pathFromStatus } from '../../../server/utils/assessmentUtils'
import { appendQueryString } from '../../../server/utils/utils'

export default class ListPage extends Page {
  constructor(pageTitle: string) {
    super(pageTitle)
  }

  static visit(status: AssessmentSearchApiStatus): ListPage {
    cy.visit(pathFromStatus(status))

    return new ListPage(ListPage.pageTitleForStatus(status))
  }

  // Searches by CRN/name while sorting by referral received date (most recent first). This is used instead of
  // searchByCrnOrName when the test needs to find a referral it has just created, because the dev environment's
  // shared test person accumulates referrals across CI runs, and the default sort (soonest bedspace required date)
  // can push a newly created referral onto a later page.
  static visitSearchedByCrnOrNameSortedByMostRecent(status: AssessmentSearchApiStatus, crnOrName: string): ListPage {
    cy.visit(appendQueryString(pathFromStatus(status), { crnOrName, sortBy: 'createdAt', sortDirection: 'desc' }))

    return new ListPage(ListPage.pageTitleForStatus(status))
  }

  private static pageTitleForStatus(status: AssessmentSearchApiStatus): string {
    if (status === 'unallocated') {
      return 'Unallocated referrals'
    }
    if (status === 'in_review') {
      return 'In review referrals'
    }
    if (status === 'ready_to_place') {
      return 'Ready to place referrals'
    }
    return 'Archived referrals'
  }

  clickAssessment(assessment: Assessment) {
    if (isFullPerson(assessment.application.person)) {
      cy.get('td')
        .contains(DateFormats.isoDateToUIDate(assessment.accommodationRequiredFromDate))
        .parent('tr')
        .contains(assessment.application.person.name)
        .click()
    } else {
      cy.get(`a[href*="${paths.assessments.summary({ id: assessment.id })}"]`).click()
    }
  }

  visitMostRecentAssessment(): void {
    cy.get('main table tbody tr')
      .first()
      .find('a')
      .first()
      .invoke('attr', 'href')
      .then(href => cy.visit(href))
  }

  shouldShowAssessments(assessments: Array<AssessmentSummary>, checkStatus = false): void {
    assessments.forEach(assessmentSummary => {
      cy.get(`a[href*="${paths.assessments.full({ id: assessmentSummary.id })}"]`)
        .parent()
        .parent()
        .within(() => {
          cy.get('th')
            .eq(0)
            .contains(personName(assessmentSummary.person, 'Limited access offender'))
            .parent()
            .contains(assessmentSummary.person.crn)
          cy.get('td').eq(0).contains(assessmentSummary.probationDeliveryUnitName)
          cy.get('td').eq(1).contains(DateFormats.isoDateToUIDate(assessmentSummary.createdAt))
          cy.get('td')
            .eq(2)
            .contains(
              assessmentSummary?.arrivalDate ? DateFormats.isoDateToUIDate(assessmentSummary?.arrivalDate) : 'N/A',
            )
          if (checkStatus) {
            cy.get('td').eq(3).contains(statusName(assessmentSummary.status))
          }
        })
    })
  }

  clickSubNav(label: string) {
    cy.get('[aria-label="Secondary navigation"] a').contains(label).click()
  }

  shouldHaveActiveSubNavItem(label: string) {
    cy.get('[aria-label="Secondary navigation"] a').contains(label).should('have.attr', 'aria-current', 'page')
  }

  checkCrnOrNameSearchValue(value: string, status: string) {
    this.shouldShowTextInputByLabel(`Search ${status} referrals with the person’s name or CRN`, value)
  }

  checkResults(assessments: AssessmentSummary[]) {
    cy.get('main table tbody tr').should('have.length', assessments.length)
    assessments.forEach(result => {
      cy.get('main table tbody').should('contain', result.person.crn)
    })
  }

  searchByCrnOrName(crn: string, status: string) {
    this.completeTextInputByLabel(`Search ${status} referrals with the person’s name or CRN`, crn)
    this.clickSubmit('Search')
  }

  clearSearch() {
    cy.get('a').contains('Clear').click()
  }

  checkNoResultsByCRN(status: string, crn: string) {
    cy.get('main table').should('not.exist')
    cy.get('h2').should('contain', `There are no results for ‘${crn}’ in ${status} referrals.`)
    cy.get('p').should('contain', 'Check the other lists.')
    cy.get('main a').contains('contact support').should('have.attr', 'href', supportLink)
  }
}
