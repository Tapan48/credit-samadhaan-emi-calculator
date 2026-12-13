# Loan EMI Calculator

A reusable React + TypeScript component that calculates the monthly EMI and total interest for a loan, with input validation.

**Live demo:** https://tapan48.github.io/credit-samadhaan-emi-calculator/

![EMI calculator screenshot](docs/screenshot.png)

## Features

- Inputs for **loan amount** (₹), **interest rate** (% p.a.) and **tenure**, in years or months
- Outputs **monthly EMI**, **total interest** and **total payment**, plus a principal-vs-interest split bar
- Results update as you type; amounts are shown in Indian format (₹5,00,000.00)
- Each field has its own error message, shown once you leave the field
- Accessible: labelled inputs, `aria-invalid` and `aria-describedby` on errors, a live results region
- Responsive from 360 px phones up to desktop

## Run locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit + component tests (Vitest)
npm run build    # type-check and production build
```

## How the EMI is calculated

Reducing-balance EMI with monthly compounding:

```
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)

P = loan amount, r = annual rate / 12 / 100, n = tenure in months
Total interest = EMI × n − P
```

At a **0% rate** the formula divides by zero, so the EMI is simply `P / n`. Values are calculated at full precision and rounded only for display.

Example: ₹1,00,000 at 10% for 12 months → EMI **₹8,791.59**, total interest **₹5,499.06**.

## Validation rules

| Field | Rule |
|---|---|
| Loan amount | Required; ₹1,000 to ₹10,00,00,000; up to 2 decimals; commas allowed (`1,00,000`) |
| Interest rate | Required; 0% to 50% p.a.; up to 2 decimals |
| Tenure | Required; whole number; 1–30 years or 1–360 months |

Signs, exponents (`1e5`) and other malformed numbers are rejected. Inputs use `type="text"` with `inputMode`, not `type="number"`, so the browser can't silently accept values like `1e5` or blank out invalid input.

## Using the component

```tsx
import { EmiCalculator } from './components/EmiCalculator'

<EmiCalculator
  defaultValues={{ amount: '1000000', rate: '8.5', tenure: '20', tenureUnit: 'years' }}
  onChange={(result) => console.log(result)} // { emi, totalInterest, totalPayment } or null if invalid
/>
```

## Project structure

```
src/
├── lib/
│   ├── emi.ts                  # pure EMI calculation + INR formatting
│   └── validation.ts           # pure input validation
├── components/
│   ├── EmiCalculator.tsx       # the reusable component
│   └── EmiCalculator.module.css
└── App.tsx                     # demo page
```

The calculation and validation are plain functions kept outside React, so they're easy to unit-test and reuse (for example on a backend). Tests live next to the code they cover: 36 tests across the three modules.

## With more time

- Month-by-month amortisation table
- Sliders synced with the number inputs
- Publish it as a framework-agnostic custom element (`<emi-calculator>`)
