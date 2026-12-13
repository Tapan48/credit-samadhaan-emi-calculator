import { describe, expect, it } from 'vitest'
import { calculateEmi, formatINR } from './emi'

describe('calculateEmi', () => {
  it.each([
    // principal, annual rate %, months, expected EMI, expected total interest
    [100_000, 10, 12, 8791.59, 5499.06],
    [1_000_000, 8.5, 240, 8678.23, 1082775.76],
    [500_000, 12, 60, 11122.22, 167333.43],
  ])('P=%d at %d%% for %d months → EMI %d', (principal, annualRate, tenureMonths, emi, interest) => {
    const result = calculateEmi({ principal, annualRate, tenureMonths })
    expect(result.emi).toBeCloseTo(emi, 2)
    expect(result.totalInterest).toBeCloseTo(interest, 1)
    expect(result.totalPayment).toBeCloseTo(principal + interest, 1)
  })

  it('handles a 0% interest rate without dividing by zero', () => {
    const result = calculateEmi({ principal: 120_000, annualRate: 0, tenureMonths: 12 })
    expect(result.emi).toBe(10_000)
    expect(result.totalInterest).toBe(0)
    expect(result.totalPayment).toBe(120_000)
  })

  it('handles a single-month tenure', () => {
    const result = calculateEmi({ principal: 12_000, annualRate: 12, tenureMonths: 1 })
    expect(result.emi).toBeCloseTo(12_120, 2)
    expect(result.totalInterest).toBeCloseTo(120, 2)
  })

  it('throws on invalid input', () => {
    expect(() => calculateEmi({ principal: 0, annualRate: 10, tenureMonths: 12 })).toThrow(RangeError)
    expect(() => calculateEmi({ principal: 1000, annualRate: -1, tenureMonths: 12 })).toThrow(RangeError)
    expect(() => calculateEmi({ principal: 1000, annualRate: 10, tenureMonths: 0 })).toThrow(RangeError)
  })
})

describe('formatINR', () => {
  it('uses Indian digit grouping and two decimals', () => {
    expect(formatINR(100000)).toBe('₹1,00,000.00')
    expect(formatINR(8791.5872)).toBe('₹8,791.59')
  })
})
