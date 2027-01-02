const loaders = {
  '/profitability': () => import('../pages/Profitability'),
  '/people': () => import('../pages/ProfitabilityCosts'),
  '/profitability/team': () => import('../pages/ProfitabilityTeam'),
  '/billing': () => import('../pages/Billing'),
  '/billing/subscriptions': () => import('../pages/Billing'),
  '/team/billing': () => import('../pages/Billing'),
  '/team/billing/subscriptions': () => import('../pages/Billing'),
  '/team/workflows': () => import('../pages/TeamWorkflows'),
  '/profitability/websites': () => import('../pages/ProfitabilityWebsites'),
  '/hosting': () => import('../pages/Hosting'),
  '/feature-list': () => import('../pages/FeatureList'),
  '/mission': () => import('../pages/Mission'),
  '/strategy': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/Strategy')]),
  '/company/2027-goals': () => import('../pages/CompanyGoals2027'),
  '/strategy/meta-ads-2027': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyMetaAds')]),
  '/strategy/seats-filled-offer-2027': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategySeatsFilled')]),
  '/strategy/cold-email-2027': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyColdEmail')]),
  '/strategy/fun-education-ads-2027': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyFunAds')]),
  '/strategy/adtoseat-2027': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyAdToSeat')]),
  '/strategy/senior-living-2027': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategySeniorLiving')]),
  '/strategy/school-verticals': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategySchoolVerticals')]),
  '/strategy/direct-mail-schools': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyDirectMailSchools')]),
  '/strategy/education-ads': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyEducationAds')]),
  '/strategy/reddit': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyReddit')]),
  '/strategy/reddit-2027': () => Promise.all([import('../pages/StrategyLayout'), import('../pages/StrategyReddit2027')]),
  '/ideal-target-client': () => import('../pages/IdealTargetClient'),
  '/score-card': () => import('../pages/ScoreCard'),
  '/leads': () => import('../pages/ScoreCard'),
  '/score-card/financials': () => import('../pages/ScoreCardFinancials'),
  '/deals': () => import('../pages/ScoreCardPipeline'),
  '/analytics': () => import('../pages/Analytics'),
  '/competitor-ads': () => import('../pages/CompetitorAds'),
  '/rfps': () => import('../pages/Rfps'),
  '/tam': () => import('../pages/Tam'),
  '/estimator': () => import('../pages/Estimator'),
  '/deals/reporting': () => import('../pages/DealReporting'),
  '/deals/proposals': () => import('../pages/Proposals'),
  '/deals/events': () => import('../pages/ChamberEvents'),
  '/pipeline': () => import('../pages/SalesPipeline'),
}

const warmed = new Set()

export function prefetchRoute(path) {
  const load = loaders[path]
  if (!load || warmed.has(path)) return
  warmed.add(path)
  load().catch(() => warmed.delete(path))
}

export function prefetchCommonRoutes() {
  ;['/profitability', '/score-card', '/score-card/financials', '/deals', '/feature-list', '/profitability/team'].forEach(prefetchRoute)
}
