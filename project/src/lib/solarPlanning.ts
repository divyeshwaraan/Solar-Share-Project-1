import type { Apartment, CommunitySolarPlan, SolarProject, User } from './types';
import { ASSUMPTIONS, calculateSolar } from './calculator';

export interface ResidentSolarEstimate {
  user: User;
  eligible: boolean;
  proposedKwh: number;
  commonContributionInr: number;
  individualContributionInr: number;
  totalContributionInr: number;
  estimatedSavingsInr: number;
}

export interface SolarPlanSummary {
  totalGenerationKwh: number;
  commonAreaGenerationKwh: number;
  individualGenerationKwh: number;
  individualDemandKwh: number;
  totalDemandKwh: number;
  commonAreaCoveragePct: number;
  individualCoveragePct: number;
  totalProjectCostInr: number;
  plannedFundingInr: number;
  fundingGapInr: number;
  fundingSurplusInr: number;
  residents: ResidentSolarEstimate[];
}

const evenShares = (residents: User[]) => Object.fromEntries(residents.map((resident) => [resident.id, residents.length ? 100 / residents.length : 0]));

export function createDefaultSolarPlan(apartment: Apartment, project: SolarProject, residents: User[]): CommunitySolarPlan {
  const totalCost = calculateSolar(project)?.installCost ?? 0;
  return {
    apartmentId: apartment.id,
    commonAreaDemandKwh: 0,
    commonAreaSolarKwh: 0,
    individualEligibleUserIds: residents.map((resident) => resident.id),
    commonAreaCostInr: Math.round(totalCost * 0.6),
    individualSolarCostInr: totalCost - Math.round(totalCost * 0.6),
    commonCapitalShares: evenShares(residents),
    individualCapitalShares: evenShares(residents),
    associationReserveInr: 0,
    approvedCapitalContributionsInr: 0,
    associationFinancingInr: 0,
    pledgedInr: 0,
    receivedInr: 0,
    approvalsRecorded: false,
    approvalReference: '',
    isConfigured: false,
    updatedAt: new Date().toISOString(),
  };
}

export function calculateSolarPlan(plan: CommunitySolarPlan, project: SolarProject, residents: User[]): SolarPlanSummary {
  const solar = calculateSolar(project);
  const totalGenerationKwh = solar?.monthlyGen ?? 0;
  const commonAreaGenerationKwh = Math.min(totalGenerationKwh, Math.max(0, plan.commonAreaSolarKwh));
  const individualGenerationKwh = Math.max(0, totalGenerationKwh - commonAreaGenerationKwh);
  const eligibleResidents = residents.filter((resident) => plan.individualEligibleUserIds.includes(resident.id));
  const individualDemandKwh = eligibleResidents.reduce((sum, resident) => sum + Math.max(0, resident.monthlyConsumption), 0);
  const plannedFundingInr = plan.associationReserveInr + plan.approvedCapitalContributionsInr + plan.associationFinancingInr;
  const totalProjectCostInr = Math.max(0, plan.commonAreaCostInr) + Math.max(0, plan.individualSolarCostInr);
  const savedCommonShares = residents.reduce((sum, resident) => sum + (plan.commonCapitalShares[resident.id] ?? 0), 0);
  const commonSharesComplete = residents.every((resident) => Object.prototype.hasOwnProperty.call(plan.commonCapitalShares, resident.id))
    && Math.abs(savedCommonShares - 100) <= 0.1;
  const commonAreaCoveragePct = plan.commonAreaDemandKwh > 0
    ? Math.min(100, (commonAreaGenerationKwh / plan.commonAreaDemandKwh) * 100)
    : 0;
  const individualCoveragePct = individualDemandKwh > 0
    ? Math.min(100, (individualGenerationKwh / individualDemandKwh) * 100)
    : 0;

  const residentEstimates = residents.map((user): ResidentSolarEstimate => {
    const eligible = plan.individualEligibleUserIds.includes(user.id);
    const proposedKwh = eligible && individualDemandKwh > 0
      ? (Math.max(0, user.monthlyConsumption) / individualDemandKwh) * individualGenerationKwh
      : 0;
    const commonSharePct = commonSharesComplete
      ? plan.commonCapitalShares[user.id] ?? 0
      : residents.length ? 100 / residents.length : 0;
    const commonContributionInr = totalProjectCostInr > 0
      ? plan.commonAreaCostInr * (commonSharePct / 100)
      : 0;
    const individualContributionInr = eligible
      ? plan.individualSolarCostInr * ((plan.individualCapitalShares[user.id] ?? 0) / 100)
      : 0;
    return {
      user,
      eligible,
      proposedKwh,
      commonContributionInr,
      individualContributionInr,
      totalContributionInr: commonContributionInr + individualContributionInr,
      estimatedSavingsInr: proposedKwh * ASSUMPTIONS.tariffPerKwh,
    };
  });

  return {
    totalGenerationKwh,
    commonAreaGenerationKwh,
    individualGenerationKwh,
    individualDemandKwh,
    totalDemandKwh: Math.max(0, plan.commonAreaDemandKwh) + individualDemandKwh,
    commonAreaCoveragePct,
    individualCoveragePct,
    totalProjectCostInr,
    plannedFundingInr,
    fundingGapInr: Math.max(0, totalProjectCostInr - plannedFundingInr),
    fundingSurplusInr: Math.max(0, plannedFundingInr - totalProjectCostInr),
    residents: residentEstimates,
  };
}
