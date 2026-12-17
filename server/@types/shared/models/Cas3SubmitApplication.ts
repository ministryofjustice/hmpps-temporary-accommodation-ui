/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Cas3EligibilityOverrideDto } from './Cas3EligibilityOverrideDto';
export type Cas3SubmitApplication = {
    arrivalDate: string;
    dutyToReferLocalAuthorityAreaName?: string;
    dutyToReferOutcome?: string;
    dutyToReferSubmissionDate?: string;
    eligibilityOverride?: Cas3EligibilityOverrideDto;
    eligibilityReason?: string;
    hasHistoryOfArson?: boolean;
    isApplicationEligible?: boolean;
    isConcerningArsonBehaviour?: boolean;
    isConcerningSexualBehaviour?: boolean;
    isDutyToReferSubmitted?: boolean;
    isHistoryOfSexualOffence?: boolean;
    isRegisteredSexOffender?: boolean;
    needsAccessibleProperty?: boolean;
    outOfRegionPduId?: string;
    outOfRegionProbationRegionId?: string;
    personReleaseDate?: string;
    prisonReleaseTypes?: Array<string>;
    probationDeliveryUnitId: string;
    summaryData: any;
    translatedDocument?: any;
};

