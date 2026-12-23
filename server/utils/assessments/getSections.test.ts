import Apply from '../../form-pages/apply'
import Assess from '../../form-pages/assess'
import { applicationFactory, assessmentFactory } from '../../testutils/factories'
import getSections from './getSections'
import isAssessment from './isAssessment'

jest.mock('../../form-pages/apply', () => {
  return {
    pages: { 'apply-page-1': {} },
    sections: [
      {
        title: 'Apply section',
        name: 'AccommodationNeed',
        tasks: [
          {
            id: 'eligibility-exception',
            title: 'Exceptional exception',
            pages: {},
          },
          {
            id: 'apply-page-1',
            title: 'Apply page one',
            pages: { 'apply-page-1': {} },
          },
        ],
      },
      {
        title: 'Check your answers',
        name: 'CheckYourAnswers',
        tasks: Array<unknown>,
      },
    ],
  }
})
jest.mock('../../form-pages/assess', () => {
  return {
    pages: { 'assess-page': {} },
    sections: [
      {
        title: 'Assess section',
        tasks: [
          {
            id: 'assess-page-1',
            title: 'Assess page one',
            pages: { 'assess-page-1': {} },
          },
        ],
      },
    ],
  }
})
jest.mock('./isAssessment')

describe('getSections', () => {
  it('returns Apply sections when given an application', () => {
    ;(isAssessment as jest.MockedFunction<typeof isAssessment>).mockReturnValue(false)

    const application = applicationFactory.build()
    const sections = getSections(application)

    expect(sections[0].tasks.map(task => task.id)).toEqual(['apply-page-1'])
    expect(sections[1]).toEqual(Apply.sections[1])
  })

  it('includes the exception task when the application has a referrer', () => {
    ;(isAssessment as jest.MockedFunction<typeof isAssessment>).mockReturnValue(false)

    const application = { ...applicationFactory.build(), referredBy: 'FAMA' }
    expect(getSections(application)[0].tasks.map(task => task.id)).toEqual(['eligibility-exception', 'apply-page-1'])
  })

  it('does not mutate the shared form when filtering tasks', () => {
    ;(isAssessment as jest.MockedFunction<typeof isAssessment>).mockReturnValue(false)

    getSections(applicationFactory.build())
    const application = { ...applicationFactory.build(), referredBy: 'FAMA' }
    expect(getSections(application)[0].tasks.map(task => task.id)).toEqual(['eligibility-exception', 'apply-page-1'])
  })

  it('excludes the exception task for an empty referrer', () => {
    ;(isAssessment as jest.MockedFunction<typeof isAssessment>).mockReturnValue(false)

    const application = { ...applicationFactory.build(), referredBy: '' }
    expect(getSections(application)[0].tasks.map(task => task.id)).toEqual(['apply-page-1'])
  })

  it('returns Assess sections when given an application', () => {
    ;(isAssessment as jest.MockedFunction<typeof isAssessment>).mockReturnValue(true)

    const assessment = assessmentFactory.build()
    const sections = getSections(assessment)

    expect(sections).toEqual(Assess.sections)
  })

  it('excludes the check your answers section when excludeCheckYourAnswers is set', () => {
    ;(isAssessment as jest.MockedFunction<typeof isAssessment>).mockReturnValue(false)

    const application = applicationFactory.build()
    const sections = getSections(application, true)

    expect(sections).toHaveLength(1)
    expect(sections[0].tasks.map(task => task.id)).toEqual(['apply-page-1'])
  })
})
