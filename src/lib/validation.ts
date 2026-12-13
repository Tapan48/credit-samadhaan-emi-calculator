import type { EmiInput } from './emi'

export type TenureUnit = 'years' | 'months'

/** Raw form values, kept as strings so the user can freely edit (or clear) a field. */
export interface RawInputs {
  amount: string
  rate: string
  tenure: string
  tenureUnit: TenureUnit
}

export type Field = 'amount' | 'rate' | 'tenure'
export type FieldErrors = Partial<Record<Field, string>>

export type ValidationResult =
  | { ok: true; values: EmiInput; errors: FieldErrors }
  | { ok: false; values: null; errors: FieldErrors }

export const LIMITS = {
  amount: { min: 1_000, max: 10_00_00_000 }, // ₹1,000 – ₹10 crore
  rate: { min: 0, max: 50 }, // % per year
  tenure: {
    years: { min: 1, max: 30 },
    months: { min: 1, max: 360 },
  },
} as const

// Digits with an optional decimal part of up to 2 places. No signs, no exponent.
const DECIMAL_2DP = /^\d+(\.\d{1,2})?$/
const WHOLE_NUMBER = /^\d+$/

/** Removes surrounding spaces and Indian/Western thousands separators, e.g. "1,00,000" → "100000". */
function normalise(value: string): string {
  return value.trim().replace(/,/g, '')
}

function validateAmount(raw: string): { value?: number; error?: string } {
  const value = normalise(raw)
  const { min, max } = LIMITS.amount
  if (value === '') return { error: 'Enter a loan amount' }
  if (!DECIMAL_2DP.test(value)) return { error: 'Enter a valid amount using digits only' }
  const amount = Number(value)
  if (amount < min || amount > max) return { error: 'Amount must be between ₹1,000 and ₹10,00,00,000' }
  return { value: amount }
}

function validateRate(raw: string): { value?: number; error?: string } {
  const value = normalise(raw)
  const { min, max } = LIMITS.rate
  if (value === '') return { error: 'Enter an interest rate' }
  if (!DECIMAL_2DP.test(value)) return { error: 'Enter a valid rate, up to 2 decimal places' }
  const rate = Number(value)
  if (rate < min || rate > max) return { error: `Rate must be between ${min}% and ${max}%` }
  return { value: rate }
}

function validateTenure(raw: string, unit: TenureUnit): { value?: number; error?: string } {
  const value = normalise(raw)
  const { min, max } = LIMITS.tenure[unit]
  if (value === '') return { error: 'Enter a loan tenure' }
  if (!WHOLE_NUMBER.test(value)) return { error: `Tenure must be a whole number of ${unit}` }
  const tenure = Number(value)
  if (tenure < min || tenure > max) return { error: `Tenure must be between ${min} and ${max} ${unit}` }
  return { value: unit === 'years' ? tenure * 12 : tenure }
}

/** Validates the raw form values and, if all are valid, converts them into calculator input. */
export function validateInputs(raw: RawInputs): ValidationResult {
  const amount = validateAmount(raw.amount)
  const rate = validateRate(raw.rate)
  const tenure = validateTenure(raw.tenure, raw.tenureUnit)

  const errors: FieldErrors = {}
  if (amount.error) errors.amount = amount.error
  if (rate.error) errors.rate = rate.error
  if (tenure.error) errors.tenure = tenure.error

  if (amount.value === undefined || rate.value === undefined || tenure.value === undefined) {
    return { ok: false, values: null, errors }
  }

  return {
    ok: true,
    values: { principal: amount.value, annualRate: rate.value, tenureMonths: tenure.value },
    errors,
  }
}
