/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApplicationStatus } from './ApplicationStatus';
import type { FullPersonSummary } from './FullPersonSummary';
import type { PersonRisks } from './PersonRisks';
import type { RestrictedPersonSummary } from './RestrictedPersonSummary';
import type { UnknownPersonSummary } from './UnknownPersonSummary';
export type Cas3ApplicationSummary = {
    createdAt: string;
    createdByUserId: string;
    id: string;
    person: (FullPersonSummary | RestrictedPersonSummary | UnknownPersonSummary);
    risks?: PersonRisks;
    status: ApplicationStatus;
    submittedAt?: string;
};

