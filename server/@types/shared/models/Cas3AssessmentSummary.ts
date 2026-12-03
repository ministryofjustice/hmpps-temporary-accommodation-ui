/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AssessmentDecision } from './AssessmentDecision';
import type { FullPersonSummary } from './FullPersonSummary';
import type { PersonRisks } from './PersonRisks';
import type { RestrictedPersonSummary } from './RestrictedPersonSummary';
import type { TemporaryAccommodationAssessmentStatus } from './TemporaryAccommodationAssessmentStatus';
import type { UnknownPersonSummary } from './UnknownPersonSummary';
export type Cas3AssessmentSummary = {
    applicationId: string;
    arrivalDate?: string;
    createdAt: string;
    dateOfInfoRequest?: string;
    decision?: AssessmentDecision;
    id: string;
    person: (FullPersonSummary | RestrictedPersonSummary | UnknownPersonSummary);
    probationDeliveryUnitName?: string;
    risks?: PersonRisks;
    status: TemporaryAccommodationAssessmentStatus;
};

