import { TemporaryAccommodationApplication as Application, Cas3Assessment as Assessment } from '../../@types/shared'
import { FormSections } from '../../@types/ui'
import Apply from '../../form-pages/apply'
import CheckYourAnswers from '../../form-pages/apply/check-your-answers'
import Assess from '../../form-pages/assess'
import isAssessment from './isAssessment'

export default (
  applicationOrAssessment: Application | Assessment,
  excludeCheckYourAnswers: boolean = false,
): FormSections => {
  const isAnAssessment = isAssessment(applicationOrAssessment)
  let sections = isAnAssessment ? Assess.sections : Apply.sections

  if (!isAnAssessment && !('referredBy' in applicationOrAssessment && applicationOrAssessment.referredBy)) {
    sections = sections.map(section =>
      section.name === 'AccommodationNeed'
        ? { ...section, tasks: section.tasks.filter(task => task.id !== 'eligibility-exception') }
        : section,
    )
  }

  return excludeCheckYourAnswers ? sections.filter(section => section.name !== CheckYourAnswers.name) : sections
}
