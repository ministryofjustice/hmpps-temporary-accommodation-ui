/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApplicationStatus } from './ApplicationStatus';
import type { AssessmentDecision } from './AssessmentDecision';
import type { FullPerson } from './FullPerson';
import type { PersonRisks } from './PersonRisks';
import type { RestrictedPerson } from './RestrictedPerson';
import type { UnknownPerson } from './UnknownPerson';
export type Cas3Application = {
    arrivalDate?: string;
    assessmentDecision?: AssessmentDecision;
    assessmentId?: string;
    createdAt: string;
    createdByUserId: string;
    data?: any;
    document?: any;
    id: string;
    offenceId: string;
    person: (FullPerson | RestrictedPerson | UnknownPerson);
    referralContext?: string;
    referredBy?: string;
    risks?: PersonRisks;
    status: ApplicationStatus;
    submittedAt?: string;
};

