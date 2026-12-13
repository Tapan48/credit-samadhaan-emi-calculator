import { useEffect, useId, useMemo, useState, type ChangeEvent, type ReactNode } from 'react'
import { calculateEmi, formatINR, type EmiResult } from '../lib/emi'
import { LIMITS, validateInputs, type Field, type RawInputs, type TenureUnit } from '../lib/validation'
import styles from './EmiCalculator.module.css'

export interface EmiCalculatorProps {
  /** Initial values for the form. */
  defaultValues?: Partial<RawInputs>
  /** Called whenever the result changes; receives null while any input is invalid. */
  onChange?: (result: EmiResult | null) => void
}

const DEFAULTS: RawInputs = { amount: '500000', rate: '10.5', tenure: '5', tenureUnit: 'years' }

/** Converts the tenure value when the unit is switched, so 5 years becomes 60 months and back. */
function convertTenure(value: string, from: TenureUnit, to: TenureUnit): string {
  const n = Number(value)
  if (from === to || value.trim() === '' || !Number.isInteger(n) || n <= 0) return value
  return to === 'months' ? String(n * 12) : String(Math.max(1, Math.round(n / 12)))
}

export function EmiCalculator({ defaultValues, onChange }: EmiCalculatorProps) {
  const id = useId()
  const [inputs, setInputs] = useState<RawInputs>({ ...DEFAULTS, ...defaultValues })
  const [touched, setTouched] = useState<Record<Field, boolean>>({ amount: false, rate: false, tenure: false })

  const validation = useMemo(() => validateInputs(inputs), [inputs])
  const result = useMemo(() => (validation.ok ? calculateEmi(validation.values) : null), [validation])

  useEffect(() => {
    onChange?.(result)
  }, [result, onChange])

  const handleChange = (field: Field) => (event: ChangeEvent<HTMLInputElement>) => {
    setInputs((prev) => ({ ...prev, [field]: event.target.value }))
  }

  const handleBlur = (field: Field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const setTenureUnit = (unit: TenureUnit) => {
    setInputs((prev) => ({ ...prev, tenureUnit: unit, tenure: convertTenure(prev.tenure, prev.tenureUnit, unit) }))
  }

  const errorFor = (field: Field) => (touched[field] ? validation.errors[field] : undefined)

  // Readable confirmation of the amount typed, e.g. "₹5,00,000.00", since lakh/crore amounts are easy to mis-type.
  const amountHint = validation.errors.amount
    ? '₹1,000 to ₹10 crore'
    : formatINR(Number(inputs.amount.replace(/,/g, '')))

  const tenureLimits = LIMITS.tenure[inputs.tenureUnit]
  const interestShare = result ? (result.totalInterest / result.totalPayment) * 100 : 0

  const fields: Array<{
    field: Field
    label: string
    hint: string
    inputMode: 'decimal' | 'numeric'
    prefix?: string
    suffix?: ReactNode
  }> = [
    { field: 'amount', label: 'Loan amount', hint: amountHint, inputMode: 'decimal', prefix: '₹' },
    { field: 'rate', label: 'Interest rate', hint: '0% to 50% per year', inputMode: 'decimal', suffix: '% p.a.' },
    {
      field: 'tenure',
      label: 'Loan tenure',
      hint: `${tenureLimits.min} to ${tenureLimits.max} ${inputs.tenureUnit}`,
      inputMode: 'numeric',
      suffix: (
        <div className={styles.toggle} role="group" aria-label="Tenure unit">
          {(['years', 'months'] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              className={styles.toggleButton}
              aria-pressed={inputs.tenureUnit === unit}
              onClick={() => setTenureUnit(unit)}
            >
              {unit === 'years' ? 'Years' : 'Months'}
            </button>
          ))}
        </div>
      ),
    },
  ]

  return (
    <section className={styles.calculator} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        Loan EMI Calculator
      </h2>

      <form className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
        {fields.map(({ field, label, hint, inputMode, prefix, suffix }) => {
          const inputId = `${id}-${field}`
          const error = errorFor(field)
          return (
            <div key={field} className={styles.field}>
              <label htmlFor={inputId} className={styles.label}>
                {label}
              </label>
              <div className={`${styles.inputRow} ${error ? styles.invalid : ''}`}>
                {prefix && (
                  <span className={styles.affix} aria-hidden="true">
                    {prefix}
                  </span>
                )}
                <input
                  id={inputId}
                  name={field}
                  type="text"
                  inputMode={inputMode}
                  autoComplete="off"
                  className={styles.input}
                  value={inputs[field]}
                  onChange={handleChange(field)}
                  onBlur={handleBlur(field)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
                />
                {typeof suffix === 'string' ? (
                  <span className={styles.affix} aria-hidden="true">
                    {suffix}
                  </span>
                ) : (
                  suffix
                )}
              </div>
              {error ? (
                <p id={`${inputId}-error`} className={styles.error}>
                  {error}
                </p>
              ) : (
                <p id={`${inputId}-hint`} className={styles.hint}>
                  {hint}
                </p>
              )}
            </div>
          )
        })}
      </form>

      <div className={styles.results} aria-live="polite" aria-atomic="true">
        <div className={styles.emi}>
          <span className={styles.resultLabel}>Monthly EMI</span>
          <strong className={styles.emiValue} data-testid="emi">
            {result ? formatINR(result.emi) : '—'}
          </strong>
        </div>

        <dl className={styles.breakdown}>
          <div>
            <dt>Principal</dt>
            <dd data-testid="principal">{result ? formatINR(validation.values!.principal) : '—'}</dd>
          </div>
          <div>
            <dt>Total interest</dt>
            <dd data-testid="total-interest">{result ? formatINR(result.totalInterest) : '—'}</dd>
          </div>
          <div>
            <dt>Total payment</dt>
            <dd data-testid="total-payment">{result ? formatINR(result.totalPayment) : '—'}</dd>
          </div>
        </dl>

        {result ? (
          <div className={styles.split}>
            <div
              className={styles.splitBar}
              role="img"
              aria-label={`Principal ${(100 - interestShare).toFixed(1)}%, interest ${interestShare.toFixed(1)}% of total payment`}
            >
              <span className={styles.splitPrincipal} style={{ width: `${100 - interestShare}%` }} />
              <span className={styles.splitInterest} style={{ width: `${interestShare}%` }} />
            </div>
            <div className={styles.legend} aria-hidden="true">
              <span>
                <i className={styles.dotPrincipal} /> Principal {(100 - interestShare).toFixed(1)}%
              </span>
              <span>
                <i className={styles.dotInterest} /> Interest {interestShare.toFixed(1)}%
              </span>
            </div>
          </div>
        ) : (
          <p className={styles.placeholder}>Enter valid values above to see your EMI.</p>
        )}
      </div>
    </section>
  )
}

export default EmiCalculator
