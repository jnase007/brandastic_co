import PageHeader from '../components/PageHeader'
import StrategyGoals2027 from '../components/strategy/StrategyGoals2027'

export default function CompanyGoals2027() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-6">
      <PageHeader
        title="2027 goals"
        description="Brandastic top goals for the year."
      />
      <StrategyGoals2027 />
    </div>
  )
}
