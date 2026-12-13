import { describe, expect, it } from 'vitest'
import { validateInputs, type RawInputs } from './validation'

const valid: RawInputs = { amount: '500000', rate: '10.5', tenure: '5', tenureUnit: 'years' }

describe('validateInputs', () => {
  it('accepts valid input and converts years to months', () => {
    const result = validateInputs(valid)
    expect(result.ok).toBe(true)
    expect(result.values).toEqual({ principal: 500000, annualRate: 10.5, tenureMonths: 60 })
    expect(result.errors).toEqual({})
  })

  it('accepts tenure in months as-is', () => {
    const result = validateInputs({ ...valid, tenure: '18', tenureUnit: 'months' })
    expect(result.values?.tenureMonths).toBe(18)
  })

  it('accepts amounts written with thousands separators and spaces', () => {
    const result = validateInputs({ ...valid, amount: ' 1,00,000 ' })
    expect(result.values?.principal).toBe(100000)
  })

  it('accepts a 0% rate and the boundary values', () => {
    expect(validateInputs({ ...valid, rate: '0' }).ok).toBe(true)
    expect(validateInputs({ ...valid, amount: '1000', rate: '50', tenure: '30' }).ok).toBe(true)
    expect(validateInputs({ ...valid, amount: '100000000', tenure: '360', tenureUnit: 'months' }).ok).toBe(true)
  })

  it('reports every empty field', () => {
    const result = validateInputs({ amount: '', rate: '  ', tenure: '', tenureUnit: 'years' })
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual({
      amount: 'Enter a loan amount',
      rate: 'Enter an interest rate',
      tenure: 'Enter a loan tenure',
    })
  })

  describe('amount', () => {
    it.each(['abc', '-5000', '1e5', '+5000', '5000.123', '12.34.5'])('rejects malformed "%s"', (amount) => {
      expect(validateInputs({ ...valid, amount }).errors.amount).toBe('Enter a valid amount using digits only')
    })

    it.each(['999', '100000001'])('rejects out-of-range %s', (amount) => {
      expect(validateInputs({ ...valid, amount }).errors.amount).toMatch(/between ₹1,000 and ₹10,00,00,000/)
    })
  })

  describe('rate', () => {
    it.each(['ten', '-1', '10.555'])('rejects malformed "%s"', (rate) => {
      expect(validateInputs({ ...valid, rate }).errors.rate).toBe('Enter a valid rate, up to 2 decimal places')
    })

    it('rejects a rate above 50%', () => {
      expect(validateInputs({ ...valid, rate: '50.01' }).errors.rate).toBe('Rate must be between 0% and 50%')
    })
  })

  describe('tenure', () => {
    it('rejects decimal tenure', () => {
      expect(validateInputs({ ...valid, tenure: '2.5' }).errors.tenure).toBe('Tenure must be a whole number of years')
    })

    it.each([
      ['0', 'years', 'Tenure must be between 1 and 30 years'],
      ['31', 'years', 'Tenure must be between 1 and 30 years'],
      ['361', 'months', 'Tenure must be between 1 and 360 months'],
    ] as const)('rejects %s %s', (tenure, tenureUnit, message) => {
      expect(validateInputs({ ...valid, tenure, tenureUnit }).errors.tenure).toBe(message)
    })
  })

  it('only reports the invalid field', () => {
    const result = validateInputs({ ...valid, rate: '75' })
    expect(result.ok).toBe(false)
    expect(Object.keys(result.errors)).toEqual(['rate'])
  })
})
