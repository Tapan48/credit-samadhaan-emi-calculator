import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EmiCalculator } from './EmiCalculator'

function setup(props: Parameters<typeof EmiCalculator>[0] = {}) {
  const user = userEvent.setup()
  render(<EmiCalculator {...props} />)
  return {
    user,
    amount: screen.getByLabelText('Loan amount'),
    rate: screen.getByLabelText('Interest rate'),
    tenure: screen.getByLabelText('Loan tenure'),
    emi: () => screen.getByTestId('emi'),
    totalInterest: () => screen.getByTestId('total-interest'),
    totalPayment: () => screen.getByTestId('total-payment'),
  }
}

describe('<EmiCalculator />', () => {
  it('shows the EMI for the default values', () => {
    const { emi, totalInterest } = setup()
    // ₹5,00,000 at 10.5% for 5 years
    expect(emi()).toHaveTextContent('₹10,746.95')
    expect(totalInterest()).toHaveTextContent('₹1,44,817.01')
  })

  it('recalculates as the user types', async () => {
    const { user, amount, rate, tenure, emi, totalInterest, totalPayment } = setup()

    await user.clear(amount)
    await user.type(amount, '100000')
    await user.clear(rate)
    await user.type(rate, '10')
    await user.click(screen.getByRole('button', { name: 'Months' }))
    await user.clear(tenure)
    await user.type(tenure, '12')

    expect(emi()).toHaveTextContent('₹8,791.59')
    expect(totalInterest()).toHaveTextContent('₹5,499.06')
    expect(totalPayment()).toHaveTextContent('₹1,05,499.06')
  })

  it('handles a 0% interest rate', async () => {
    const { user, rate, emi, totalInterest } = setup({
      defaultValues: { amount: '120000', tenure: '1', tenureUnit: 'years' },
    })
    await user.clear(rate)
    await user.type(rate, '0')

    expect(emi()).toHaveTextContent('₹10,000.00')
    expect(totalInterest()).toHaveTextContent('₹0.00')
  })

  it('shows a field error after blur and hides the result', async () => {
    const { user, amount, emi } = setup()

    await user.clear(amount)
    await user.type(amount, '500')
    // While the field still has focus no error is shown yet, but the result is already hidden.
    expect(screen.queryByText(/Amount must be between/)).not.toBeInTheDocument()
    expect(emi()).toHaveTextContent('—')

    await user.tab()
    const error = screen.getByText('Amount must be between ₹1,000 and ₹10,00,00,000')
    expect(error).toBeInTheDocument()
    expect(amount).toHaveAttribute('aria-invalid', 'true')
    expect(amount).toHaveAccessibleDescription(error.textContent!)
    expect(screen.getByText('Enter valid values above to see your EMI.')).toBeInTheDocument()
  })

  it('validates each field independently', async () => {
    const { user, rate, tenure } = setup()

    await user.clear(rate)
    await user.type(rate, '75')
    await user.clear(tenure)
    await user.type(tenure, '2.5')
    await user.tab()

    expect(screen.getByText('Rate must be between 0% and 50%')).toBeInTheDocument()
    expect(screen.getByText('Tenure must be a whole number of years')).toBeInTheDocument()
    expect(screen.getByLabelText('Loan amount')).not.toHaveAttribute('aria-invalid')
  })

  it('converts the tenure when switching between years and months', async () => {
    const { user, tenure, emi } = setup()
    const before = emi().textContent

    await user.click(screen.getByRole('button', { name: 'Months' }))
    expect(tenure).toHaveValue('60')
    expect(screen.getByRole('button', { name: 'Months' })).toHaveAttribute('aria-pressed', 'true')
    expect(emi().textContent).toBe(before)

    await user.click(screen.getByRole('button', { name: 'Years' }))
    expect(tenure).toHaveValue('5')
  })

  it('calls onChange with the result, or null while inputs are invalid', async () => {
    const onChange = vi.fn()
    const { user, amount } = setup({ onChange })

    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ emi: expect.closeTo(10746.95, 2) }))

    await user.clear(amount)
    expect(onChange).toHaveBeenLastCalledWith(null)
  })
})
