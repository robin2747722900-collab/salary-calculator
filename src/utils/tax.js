const MONTHLY_DEDUCTION = 5000;

// 2024 Chinese IIT annual cumulative withholding brackets.
const annualTaxBrackets = [
  { limit: 36000, rate: 0.03, quickDeduction: 0 },
  { limit: 144000, rate: 0.1, quickDeduction: 2520 },
  { limit: 300000, rate: 0.2, quickDeduction: 16920 },
  { limit: 420000, rate: 0.25, quickDeduction: 31920 },
  { limit: 660000, rate: 0.3, quickDeduction: 52920 },
  { limit: 960000, rate: 0.35, quickDeduction: 85920 },
  { limit: Infinity, rate: 0.45, quickDeduction: 181920 },
];

export function calcSocialSecurity(grossMonthlySalary, ratio = 0.105) {
  return Math.max(grossMonthlySalary * ratio, 0);
}

export function calcTaxesByAnnualCumulative(
  grossMonthlySalary,
  socialSecurityMonthly,
  months = 12
) {
  let paidTax = 0;
  const monthlyTaxes = [];

  for (let month = 1; month <= months; month += 1) {
    const cumulativeTaxableIncome = Math.max(
      (grossMonthlySalary - socialSecurityMonthly - MONTHLY_DEDUCTION) * month,
      0
    );
    const bracket = annualTaxBrackets.find(
      (item) => cumulativeTaxableIncome <= item.limit
    );
    const cumulativeTax = Math.max(
      cumulativeTaxableIncome * bracket.rate - bracket.quickDeduction,
      0
    );
    const currentMonthTax = Math.max(cumulativeTax - paidTax, 0);
    monthlyTaxes.push(currentMonthTax);
    paidTax += currentMonthTax;
  }

  const annualTax = monthlyTaxes.reduce((sum, item) => sum + item, 0);
  return {
    monthlyTaxes,
    annualTax,
    averageMonthlyTax: annualTax / months,
  };
}

export function calculateSalaryBreakdown({
  monthlySalary,
  annualBonus,
  socialSecurityRatio,
  monthlyRent,
  monthlyLivingCost = 0,
  hoursPerDay,
  daysPerMonth,
  taxMode = "simple",
}) {
  const monthlySocialSecurity = calcSocialSecurity(monthlySalary, socialSecurityRatio);
  const taxByAnnualCumulative = calcTaxesByAnnualCumulative(
    monthlySalary,
    monthlySocialSecurity,
    12
  );
  const monthlyTax =
    taxMode === "annual-cumulative"
      ? taxByAnnualCumulative.averageMonthlyTax
      : taxByAnnualCumulative.monthlyTaxes[0];
  const monthlyTakeHome = monthlySalary - monthlySocialSecurity - monthlyTax;

  const annualTax =
    taxMode === "annual-cumulative"
      ? taxByAnnualCumulative.annualTax
      : taxByAnnualCumulative.monthlyTaxes[0] * 12;
  const annualTakeHome =
    monthlySalary * 12 - monthlySocialSecurity * 12 - annualTax + annualBonus;
  const annualRent = monthlyRent * 12;
  const annualLivingCost = monthlyLivingCost * 12;
  const annualNetAfterRent = annualTakeHome - annualRent;
  const annualNetAfterAllCosts = annualTakeHome - annualRent - annualLivingCost;
  const monthlyWorkHours = Math.max(hoursPerDay * daysPerMonth, 1);
  const realHourlyRate =
    ((monthlyTakeHome - monthlyRent) + annualBonus / 12) / monthlyWorkHours;

  return {
    monthlySocialSecurity,
    monthlyTax,
    annualTax,
    monthlyTakeHome,
    annualTakeHome,
    annualRent,
    annualLivingCost,
    annualNetAfterRent,
    annualNetAfterAllCosts,
    monthlyWorkHours,
    realHourlyRate,
  };
}
