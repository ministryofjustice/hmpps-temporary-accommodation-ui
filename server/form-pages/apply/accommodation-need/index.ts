import { Section } from '../../utils/decorators'
import Consent from './consent'
import ContactDetails from './contact-details'
import Eligibility from './eligibility'
import PlacementLocation from './placement-location'
import SentenceInformation from './sentence-information'
import OffenceAndBehaviourSummary from './offence-and-behaviour-summary'
import EligibilityException from './eligibility-exception'

@Section({
  title: 'Accommodation need',
  tasks: [
    EligibilityException,
    PlacementLocation,
    OffenceAndBehaviourSummary,
    SentenceInformation,
    ContactDetails,
    Eligibility,
    Consent,
  ],
})
export default class AccommodationNeed {}
