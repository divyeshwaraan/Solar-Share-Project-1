export interface CalcInputs {
  rooftopArea: number;
  usableArea: number;
  panelWattage: number;
  costPerKw: number;
  panelCount?: number;
}

export interface CalcResult {
  panelCount: number;
  capacityKw: number;
  dailyGen: number;
  monthlyGen: number;
  annualGen: number;
  installCost: number;
  requiredUsable: number;
  usableUtilisation: number;
  annualSavings: number;
  paybackYears: number;
  co2PerYear: number;
}

// Fixed assumptions, clearly disclosed in the UI.
export const ASSUMPTIONS = {
  panelAreaM2: 2.3,
  dailySunHours: 4.8,
  performanceRatio: 0.8,
  tariffPerKwh: 8,
  gridCo2PerKwh: 0.82,
};

export const calculateSolar = (i: CalcInputs): CalcResult | null => {
  if (i.rooftopArea <= 0 || i.usableArea <= 0 || i.panelWattage <= 0 || i.costPerKw <= 0) return null;
  const panelsByArea = i.panelCount === undefined
    ? Math.floor(i.usableArea / ASSUMPTIONS.panelAreaM2)
    : Math.max(0, Math.floor(i.panelCount));
  const panelCount = i.panelCount === undefined
    ? Math.max(0, Math.min(panelsByArea, Math.floor((i.usableArea * 1000) / i.panelWattage)))
    : panelsByArea;
  if (panelCount === 0) return null;
  const capacityKw = (panelCount * i.panelWattage) / 1000;
  const dailyGen = capacityKw * ASSUMPTIONS.dailySunHours * ASSUMPTIONS.performanceRatio;
  const monthlyGen = dailyGen * 30;
  const annualGen = dailyGen * 365;
  const installCost = capacityKw * i.costPerKw;
  const annualSavings = annualGen * ASSUMPTIONS.tariffPerKwh;
  return {
    panelCount,
    capacityKw,
    dailyGen,
    monthlyGen,
    annualGen,
    installCost,
    requiredUsable: panelCount * ASSUMPTIONS.panelAreaM2,
    usableUtilisation: (panelCount * ASSUMPTIONS.panelAreaM2) / i.usableArea,
    annualSavings,
    paybackYears: annualSavings > 0 ? installCost / annualSavings : 0,
    co2PerYear: (annualGen * ASSUMPTIONS.gridCo2PerKwh) / 1000,
  };
};
