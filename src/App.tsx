import { EmiCalculator } from './components/EmiCalculator'

function App() {
  return (
    <main className="page">
      <EmiCalculator />
      <p className="note">
        EMI is calculated on a reducing balance with monthly compounding. Figures are indicative.
      </p>
    </main>
  )
}

export default App
