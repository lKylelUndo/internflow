import {
  DeploymentStatus,
  EvaluationStatus,
  ReportStatus,
} from '@/generated/prisma/client';
import {
  findAllDeploymentsForAdmin,
  findAdminEvaluationStatusGroups,
  findAdminReportStatusGroups,
} from '@/repositories/deployment.repository';
import type {
  AdminDeployment,
  AdminDeploymentEvaluationCounts,
  AdminDeploymentFilters,
  AdminDeploymentReportCounts,
  AdminDeploymentSummary,
  ListAdminDeploymentsData,
} from '@/types/admin';
import type { ServiceResponse } from '@/types/api';

const emptyReportCounts = (): AdminDeploymentReportCounts => ({
  total: 0,
  pending: 0,
  reviewed: 0,
  revisionRequested: 0,
  approved: 0,
});

const emptyEvaluationCounts = (): AdminDeploymentEvaluationCounts => ({
  total: 0,
  pending: 0,
  submitted: 0,
  reviewed: 0,
});

export const listAdminDeploymentsService = {
  execute: async (
    filters: AdminDeploymentFilters,
  ): Promise<ServiceResponse<ListAdminDeploymentsData>> => {
    try {
      const deployments = await findAllDeploymentsForAdmin(filters);
      const deploymentIds = deployments.map((deployment) => deployment.id);

      const reportCountsById = new Map<string, AdminDeploymentReportCounts>(
        deploymentIds.map((id) => [id, emptyReportCounts()]),
      );
      const evaluationCountsById = new Map<string, AdminDeploymentEvaluationCounts>(
        deploymentIds.map((id) => [id, emptyEvaluationCounts()]),
      );

      if (deploymentIds.length > 0) {
        const [reportGroups, evaluationGroups] = await Promise.all([
          findAdminReportStatusGroups(deploymentIds),
          findAdminEvaluationStatusGroups(deploymentIds),
        ]);

        for (const group of reportGroups) {
          const counts = reportCountsById.get(group.deploymentId);
          if (!counts) continue;

          counts.total += group._count._all;
          if (group.status === ReportStatus.PENDING) counts.pending += group._count._all;
          if (group.status === ReportStatus.REVIEWED) counts.reviewed += group._count._all;
          if (group.status === ReportStatus.REVISION_REQUESTED) {
            counts.revisionRequested += group._count._all;
          }
          if (group.status === ReportStatus.APPROVED) counts.approved += group._count._all;
        }

        for (const group of evaluationGroups) {
          const counts = evaluationCountsById.get(group.deploymentId);
          if (!counts) continue;

          counts.total += group._count._all;
          if (group.status === EvaluationStatus.PENDING) counts.pending += group._count._all;
          if (group.status === EvaluationStatus.SUBMITTED) counts.submitted += group._count._all;
          if (group.status === EvaluationStatus.REVIEWED) counts.reviewed += group._count._all;
        }
      }

      const rows: AdminDeployment[] = deployments.map((deployment) => ({
        ...deployment,
        reportCounts: reportCountsById.get(deployment.id) ?? emptyReportCounts(),
        evaluationCounts: evaluationCountsById.get(deployment.id) ?? emptyEvaluationCounts(),
      }));

      const reports = emptyReportCounts();
      const evaluations = emptyEvaluationCounts();
      for (const counts of reportCountsById.values()) {
        reports.total += counts.total;
        reports.pending += counts.pending;
        reports.reviewed += counts.reviewed;
        reports.revisionRequested += counts.revisionRequested;
        reports.approved += counts.approved;
      }
      for (const counts of evaluationCountsById.values()) {
        evaluations.total += counts.total;
        evaluations.pending += counts.pending;
        evaluations.submitted += counts.submitted;
        evaluations.reviewed += counts.reviewed;
      }

      const summary: AdminDeploymentSummary = {
        total: deployments.length,
        pendingAcceptance: deployments.filter(
          (deployment) => deployment.status === DeploymentStatus.PENDING_ACCEPTANCE,
        ).length,
        active: deployments.filter(
          (deployment) =>
            deployment.status === DeploymentStatus.DEPLOYED ||
            deployment.status === DeploymentStatus.IN_PROGRESS,
        ).length,
        completed: deployments.filter(
          (deployment) => deployment.status === DeploymentStatus.COMPLETED,
        ).length,
        cancelled: deployments.filter(
          (deployment) => deployment.status === DeploymentStatus.CANCELLED,
        ).length,
        reports,
        evaluations,
      };

      return {
        status: 'success',
        code: 200,
        message: 'Admin deployment oversight retrieved successfully',
        data: { deployments: rows, summary },
      };
    } catch (error) {
      console.error('listAdminDeploymentsService', error);
      return { status: 'error', code: 500, message: 'Failed to retrieve deployment oversight' };
    }
  },
};
