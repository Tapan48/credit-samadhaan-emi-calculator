export interface EmiInput {
  /** Loan amount (principal) in rupees. */
  principal: number
  /** Annual interest rate in percent, e.g. 10.5 for 10.5% p.a. */
  annualRate: number
  /** Loan tenure in months. */
  tenureMonths: number
}

export interface EmiResult {
  /** Monthly instalment. */
  emi: number
  /** Total interest paid over the tenure. */
  totalInterest: number
  /** Principal + total interest. */
  totalPayment: number
}

/**
 * Calculates the monthly EMI for a reducing-balance loan.
 *
 * EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
 * where r is the monthly rate (annualRate / 12 / 100) and n the tenure in months.
 * At a 0% rate the formula divides by zero, so the EMI is simply P / n.
 *
 * Values are returned at full precision; round only when displaying.
 */
export function calculateEmi({ principal, annualRate, tenureMonths }: EmiInput): EmiResult {
  if (principal <= 0 || tenureMonths <= 0 || annualRate < 0) {
    throw new RangeError('principal and tenure must be positive and rate non-negative')
  }

  const monthlyRate = annualRate / 12 / 100

  let emi: number
  if (monthlyRate === 0) {
    emi = principal / tenureMonths
  } else {
    const growth = Math.pow(1 + monthlyRate, tenureMonths)
    emi = (principal * monthlyRate * growth) / (growth - 1)
  }

  const totalPayment = emi * tenureMonths
  const totalInterest = totalPayment - principal

  return { emi, totalInterest, totalPayment }
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Formats a number as Indian rupees with Indian digit grouping, e.g. ₹1,00,000.00 */
export function formatINR(value: number): string {
  return inrFormatter.format(value)
}
