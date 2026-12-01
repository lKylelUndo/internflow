import {
  AccountStatus,
  ApplicationStatus,
  DeploymentStatus,
  EligibilityStatus,
  EvaluationStatus,
  ReportStatus,
  RoleType,
} from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { AdminStatsData } from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

type CountGroup = { _count: { _all: number } };

const sumCounts = <T extends CountGroup>(groups: T[]): number =>
  groups.reduce((total, group) => total + group._count._all, 0);

export const adminStatsService = {
  execute: async (): Promise<ServiceResponse<AdminStatsData>> => {
    try {
      const [
        accountGroups,
        studentGroups,
        companyGroups,
        internshipGroups,
        applicationGroups,
        deploymentGroups,
        reportGroups,
        evaluationGroups,
      ] = await Promise.all([
        prisma.user.groupBy({
          by: ['role', 'accountStatus'],
          where: { role: { in: [RoleType.DEAN, RoleType.COMPANY_SUPERVISOR] } },
          _count: { _all: true },
        }),
        prisma.studentProfile.groupBy({
          by: ['eligibilityStatus'],
          _count: { _all: true },
        }),
        prisma.company.groupBy({
          by: ['isActive'],
          _count: { _all: true },
        }),
        prisma.internship.groupBy({
          by: ['isOpen'],
          _count: { _all: true },
        }),
        prisma.internshipApplication.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
        prisma.deployment.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
        prisma.accomplishmentReport.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
        prisma.evaluation.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
      ]);

      const accountCount = (role: RoleType, status?: AccountStatus) =>
        sumCounts(
          accountGroups.filter(
            (group) => group.role === role && (status === undefined || group.accountStatus === status),
          ),
        );
      const eligibilityCount = (status: EligibilityStatus) =>
        sumCounts(studentGroups.filter((group) => group.eligibilityStatus === status));
      const applicationCount = (status: ApplicationStatus) =>
        sumCounts(applicationGroups.filter((group) => group.status === status));
      const deploymentCount = (...statuses: DeploymentStatus[]) =>
        sumCounts(deploymentGroups.filter((group) => statuses.includes(group.status)));
      const reportCount = (status: ReportStatus) =>
        sumCounts(reportGroups.filter((group) => group.status === status));
      const evaluationCount = (status: EvaluationStatus) =>
        sumCounts(evaluationGroups.filter((group) => group.status === status));

      const stats: AdminStatsData['stats'] = {
        accounts: {
          deans: {
            total: accountCount(RoleType.DEAN),
            pending: accountCount(RoleType.DEAN, AccountStatus.PENDING_VERIFICATION),
            active: accountCount(RoleType.DEAN, AccountStatus.ACTIVE),
            suspended: accountCount(RoleType.DEAN, AccountStatus.SUSPENDED),
          },
          supervisors: {
            total: accountCount(RoleType.COMPANY_SUPERVISOR),
            pending: accountCount(RoleType.COMPANY_SUPERVISOR, AccountStatus.PENDING_VERIFICATION),
            active: accountCount(RoleType.COMPANY_SUPERVISOR, AccountStatus.ACTIVE),
            suspended: accountCount(RoleType.COMPANY_SUPERVISOR, AccountStatus.SUSPENDED),
          },
          students: {
            total: sumCounts(studentGroups),
            pendingEligibility: eligibilityCount(EligibilityStatus.PENDING),
            eligible: eligibilityCount(EligibilityStatus.ELIGIBLE),
            ineligible: eligibilityCount(EligibilityStatus.INELIGIBLE),
          },
        },
        operations: {
          companies: {
            total: sumCounts(companyGroups),
            active: sumCounts(companyGroups.filter((group) => group.isActive)),
          },
          internships: {
            total: sumCounts(internshipGroups),
            open: sumCounts(internshipGroups.filter((group) => group.isOpen)),
          },
          applications: {
            total: sumCounts(applicationGroups),
            pending: applicationCount(ApplicationStatus.PENDING),
            approved: applicationCount(ApplicationStatus.APPROVED),
          },
          deployments: {
            total: sumCounts(deploymentGroups),
            pendingAcceptance: deploymentCount(DeploymentStatus.PENDING_ACCEPTANCE),
            active: deploymentCount(DeploymentStatus.DEPLOYED, DeploymentStatus.IN_PROGRESS),
            completed: deploymentCount(DeploymentStatus.COMPLETED),
          },
        },
        monitoring: {
          reports: {
            pending: reportCount(ReportStatus.PENDING),
            revisionRequested: reportCount(ReportStatus.REVISION_REQUESTED),
            approved: reportCount(ReportStatus.APPROVED),
          },
          evaluations: {
            pending: evaluationCount(EvaluationStatus.PENDING),
            submitted: evaluationCount(EvaluationStatus.SUBMITTED),
            reviewed: evaluationCount(EvaluationStatus.REVIEWED),
          },
        },
      };

      return {
        status: 'success',
        code: 200,
        message: 'Admin overview retrieved successfully',
        data: { stats },
      };
    } catch (error) {
      console.error('adminStatsService', error);
      return { status: 'error', code: 500, message: 'Failed to retrieve admin overview' };
    }
  },
};
