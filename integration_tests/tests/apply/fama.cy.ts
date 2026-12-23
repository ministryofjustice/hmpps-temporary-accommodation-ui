import { ActiveOffence, Cas3Application, Person, TemporaryAccommodationUser } from '@approved-premises/api'
import ApplyHelper from '../../../cypress_shared/helpers/apply'
import { SelectOffencePage, TaskListPage } from '../../../cypress_shared/pages/apply'
import Page from '../../../cypress_shared/pages/page'
import { setupTestUser } from '../../../cypress_shared/utils/setupTestUser'
import paths from '../../../server/paths/apply'
import { activeOffenceFactory, cas3ApplicationFactory, personFactory, risksFactory } from '../../../server/testutils/factories'

context('FAMA referrals', () => {
  const answers = {
    exceptionReason: 'other',
    otherDetail: 'Details supporting the exception',
    managerName: 'Manager Name',
  }

  beforeEach(() => {
    cy.task('reset')
    setupTestUser('referrer')
    cy.task('stubApplications', [])
    cy.signIn()
  })

  const setupApplication = (offenceCount: number, referredBy?: string) => {
    const person = personFactory.build()
    const offences = activeOffenceFactory.buildList(offenceCount)
    const application = cas3ApplicationFactory.build({
      person,
      referredBy,
      referralContext: referredBy ? 'eligible' : undefined,
      risks: risksFactory.retrived().build({ crn: person.crn }),
    })

    cy.get<TemporaryAccommodationUser | TemporaryAccommodationUser[]>('@actingUser').then(actingUser => {
      const user = Array.isArray(actingUser) ? actingUser[0] : actingUser
      new ApplyHelper(application, person, offences, 'integration', user).setupApplicationStubs()
    })

    return { person, offences, application }
  }

  const visitFama = (person: Person) => {
    cy.visit(`${paths.applications.famaOverride.pattern}?crn=${person.crn}&context=eligible`)
    cy.get('h1').should('contain', 'Confirm')
    cy.get('input[name="referredBy"]').should('have.value', 'FAMA')
    cy.get('input[name="referralContext"]').should('have.value', 'eligible')
    cy.contains('button', 'Confirm details').click()
  }

  const verifyCreation = (person: Person, offence: ActiveOffence) => {
    cy.task('verifyApplicationCreate').then((requests: Array<{ body: string }>) => {
      expect(requests).to.have.length(1)
      expect(JSON.parse(requests[0].body)).to.include({
        crn: person.crn,
        convictionId: offence.convictionId,
        deliusEventNumber: offence.deliusEventNumber,
        offenceId: offence.offenceId,
        referredBy: 'FAMA',
        referralContext: 'eligible',
      })
    })
  }

  const completeException = (application: Cas3Application) => {
    cy.location('pathname').should(
      'eq',
      paths.applications.pages.show({ id: application.id, task: 'eligibility-exception', page: 'eligibility-reason' }),
    )
    cy.get('h1').contains('Eligibility exception')
    cy.contains('button', 'Save and continue').click()
    cy.get('.govuk-error-summary').should('contain', 'You must choose a reason')
    cy.get('.govuk-error-summary').should('contain', 'Enter details about selected reasons')
    cy.get('.govuk-error-summary').should('contain', 'Enter senior manager')

    cy.get('input[name="exceptionReason"][value="other"]').check()
    cy.get('textarea[name="otherDetail"]').type(answers.otherDetail)
    cy.get('input[name="managerName"]').type(answers.managerName)
    cy.contains('button', 'Save and continue').click()

    cy.location('pathname').should('eq', paths.applications.show({ id: application.id }))
    cy.get('#eligibility-exception-status').should('contain', 'Completed')
    cy.task('verifyApplicationUpdate', application.id).then((requests: Array<{ body: string }>) => {
      expect(requests).to.have.length(1)
      expect(JSON.parse(requests[0].body).data['eligibility-exception']['eligibility-reason']).to.deep.equal(answers)
    })
  }

  it('creates a FAMA referral, saves exception answers and returns to the task list', () => {
    const { person, offences, application } = setupApplication(1, 'FAMA')

    visitFama(person)
    verifyCreation(person, offences[0])
    completeException(application)
  })

  it('retains the referral details when the user selects an offence', () => {
    const { person, offences, application } = setupApplication(2, 'FAMA')

    visitFama(person)
    cy.location('pathname').should('eq', paths.applications.people.selectOffence({ crn: person.crn }))
    cy.location('search').should('contain', 'referredBy=FAMA').and('contain', 'referralContext=eligible')
    const selectOffencePage = Page.verifyOnPage(SelectOffencePage, person, offences)
    selectOffencePage.selectOffence(offences[1])
    selectOffencePage.clickSubmit()

    verifyCreation(person, offences[1])
    completeException(application)
  })

  it('does not show the exception task for a standard referral', () => {
    const { person, offences, application } = setupApplication(1)

    cy.get<TemporaryAccommodationUser | TemporaryAccommodationUser[]>('@actingUser').then(actingUser => {
      const user = Array.isArray(actingUser) ? actingUser[0] : actingUser
      new ApplyHelper(application, person, offences, 'integration', user).startApplication()
    })
    Page.verifyOnPage(TaskListPage, application)
    cy.get('#eligibility-exception-status').should('not.exist')
    cy.task('verifyApplicationCreate').then((requests: Array<{ body: string }>) => {
      const body = JSON.parse(requests[0].body)
      expect(body).not.to.have.property('referredBy')
      expect(body).not.to.have.property('referralContext')
    })
  })

  it('includes the exception in check your answers and the submission', () => {
    const { application } = setupApplication(1, 'FAMA')

    cy.fixture('applicationData.json').then(data => {
      application.data = { ...data, 'eligibility-exception': { 'eligibility-reason': answers } }
      cy.task('stubApplicationGet', { application })
    })
    cy.visit(paths.applications.pages.show({ id: application.id, task: 'check-your-answers', page: 'review' }))
    cy.get('[data-cy-check-your-answers-section="eligibility-exception"]').within(() => {
      cy.get('h3').should('contain.text', 'Exceptional case')
      cy.contains('Why are you applying for a CAS3 placement?')
      cy.contains('Other')
      cy.contains(answers.otherDetail)
      cy.contains(answers.managerName)
      cy.get('.govuk-summary-list__row').should('have.length', 3)
    })
    cy.visit(paths.applications.show({ id: application.id }))
    cy.get('input[value="submit"]').check()
    cy.contains('button', 'Submit referral').click()

    cy.task('verifyApplicationSubmit', application.id).then((requests: Array<{ body: string }>) => {
      expect(requests).to.have.length(1)
      expect(JSON.parse(requests[0].body).eligibilityOverride).to.deep.equal({
        reason: answers.exceptionReason,
        supportingInformation: answers.otherDetail,
        approvingManagerName: answers.managerName,
      })
    })
  })
})
