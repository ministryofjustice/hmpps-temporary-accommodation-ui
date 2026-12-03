import { Page, expect } from '@playwright/test'
import {
  ApplicationsIndexPage,
  ConfirmDetailsPage,
  EnterCrnPage,
  StartPage,
  SubmissionConfirmationPage,
} from '../pages/apply/applicationEntryPages'
import { TaskListPage } from '../pages/apply/taskListPage'
import { CheckYourAnswersPage } from '../pages/apply/checkYourAnswersPage'
import { ApplicationListPage } from '../pages/apply/applicationListPage'
import { ApplicationFullPage } from '../pages/apply/applicationFullPage'
import {
  ConsentTask,
  ContactDetailsTask,
  EligibilityTask,
  OffenceAndBehaviourSummaryTask,
  PlacementLocationTask,
  SentenceInformationTask,
} from '../pages/apply/accommodationNeedTasks'
import {
  ApprovalsForSpecificRisksTask,
  BehaviourInCasTask,
  LicenceConditionsTask,
  PlacementConsiderationsTask,
  PrisonInformationTask,
} from '../pages/apply/assessPlacementRisksTasks'
import {
  DisabilityCulturalAndSpecificNeedsTask,
  FoodAllergiesTask,
  MoveOnPlanTask,
  SafeguardingAndSupportTask,
} from '../pages/apply/requirementsForPlacementTasks'
import { AccommodationReferralDetailsTask } from '../pages/apply/requiredReferralsTasks'
import { ApplicationData } from '../utils/apply'

export const startApplication = async (page: Page, crn: string, personName: string): Promise<string> => {
  const applicationsIndexPage = await ApplicationsIndexPage.goto(page)
  await applicationsIndexPage.clickStartNow()

  const startPage = await StartPage.initialise(page)
  await startPage.clickStartNow()

  const enterCrnPage = await EnterCrnPage.initialise(page)
  await enterCrnPage.enterCrn(crn)
  await enterCrnPage.clickSubmit()

  const confirmDetailsPage = await ConfirmDetailsPage.initialise(page, personName)
  await confirmDetailsPage.clickSubmit()

  await TaskListPage.initialise(page)

  const match = page.url().match(/referrals\/([^/]+)/)
  if (!match) {
    throw new Error(`Could not find application id in URL: ${page.url()}`)
  }

  return match[1]
}

export const fillInApplication = async (page: Page, applicationData: ApplicationData): Promise<void> => {
  const tasks: Array<[string, string, (data: ApplicationData) => Promise<void>]> = [
    ['placement-location', 'offence-and-behaviour-summary', data => new PlacementLocationTask(page).complete(data)],
    [
      'offence-and-behaviour-summary',
      'sentence-information',
      data => new OffenceAndBehaviourSummaryTask(page).complete(data),
    ],
    ['sentence-information', 'contact-details', data => new SentenceInformationTask(page).complete(data)],
    ['contact-details', 'eligibility', data => new ContactDetailsTask(page).complete(data)],
    ['eligibility', 'consent', data => new EligibilityTask(page).complete(data)],
    ['consent', 'licence-conditions', data => new ConsentTask(page).complete(data)],
    ['licence-conditions', 'prison-information', data => new LicenceConditionsTask(page).complete(data)],
    ['prison-information', 'placement-considerations', () => new PrisonInformationTask(page).complete()],
    [
      'placement-considerations',
      'approvals-for-specific-risks',
      data => new PlacementConsiderationsTask(page).complete(data),
    ],
    [
      'approvals-for-specific-risks',
      'behaviour-in-cas',
      data => new ApprovalsForSpecificRisksTask(page).complete(data),
    ],
    ['behaviour-in-cas', 'disability-cultural-and-specific-needs', data => new BehaviourInCasTask(page).complete(data)],
    [
      'disability-cultural-and-specific-needs',
      'safeguarding-and-support',
      data => new DisabilityCulturalAndSpecificNeedsTask(page).complete(data),
    ],
    ['safeguarding-and-support', 'food-allergies', data => new SafeguardingAndSupportTask(page).complete(data)],
    ['food-allergies', 'move-on-plan', data => new FoodAllergiesTask(page).complete(data)],
    ['move-on-plan', 'accommodation-referral-details', data => new MoveOnPlanTask(page).complete(data)],
    [
      'accommodation-referral-details',
      'check-your-answers',
      data => new AccommodationReferralDetailsTask(page).complete(data),
    ],
  ]

  for (const [taskName, nextTaskName, complete] of tasks) {
    // eslint-disable-next-line no-await-in-loop
    const taskListPage = await TaskListPage.initialise(page)
    // eslint-disable-next-line no-await-in-loop
    await taskListPage.clickTask(taskName)

    // eslint-disable-next-line no-await-in-loop
    await complete(applicationData)

    // eslint-disable-next-line no-await-in-loop
    const completedTaskListPage = await TaskListPage.initialise(page)
    // eslint-disable-next-line no-await-in-loop
    await completedTaskListPage.expectTaskStatus(taskName, 'Completed')
    // eslint-disable-next-line no-await-in-loop
    await completedTaskListPage.expectTaskStatus(nextTaskName, 'Not started')
  }

  const taskListPageForCheckYourAnswers = await TaskListPage.initialise(page)
  await taskListPageForCheckYourAnswers.clickTask('check-your-answers')

  const checkYourAnswersPage = await CheckYourAnswersPage.initialise(page)
  await checkYourAnswersPage.clickContinue()

  const taskListPageAfterCheckYourAnswers = await TaskListPage.initialise(page)
  await taskListPageAfterCheckYourAnswers.expectTaskStatus('check-your-answers', 'Completed')

  await taskListPageAfterCheckYourAnswers.checkAndSubmitReferral()
}

export const seeConfirmation = async (page: Page): Promise<void> => {
  const confirmationPage = await SubmissionConfirmationPage.initialise(page)
  await expect(page.getByRole('link', { name: 'What did you think of this service?' })).toHaveAttribute(
    'href',
    'https://forms.office.com/e/SsWLbpUgtx',
  )
  await confirmationPage.clickBackToDashboard()
}

export const viewSubmittedApplication = async (
  page: Page,
  { applicationId, crn, personName }: { applicationId: string; crn: string; personName: string },
): Promise<void> => {
  const applicationListPage = await ApplicationListPage.initialise(page)
  await applicationListPage.clickSubmittedTab()
  await applicationListPage.expectSubmittedApplicationRow(applicationId, personName, crn)

  await applicationListPage.clickSubmittedApplication(applicationId)

  await ApplicationFullPage.initialise(page, personName)
}
