import tradeCsv from '../data/trade-tam.csv?raw'
import totalsCsv from '../data/grand-totals.csv?raw'
import { chartVerticals, headlineFrom, parseTotalsCsv, parseTradeCsv } from './schoolVerticals'

export const tradeVerticals = parseTradeCsv(tradeCsv)
export const grandTotals = parseTotalsCsv(totalsCsv)
export const schoolHeadline = headlineFrom(grandTotals, tradeVerticals)
export const forProfitCredentialBars = chartVerticals(tradeVerticals)

export function findVertical(prefix) {
  return tradeVerticals.find((row) => row.vertical.startsWith(prefix)) || null
}

export function findTotal(prefix) {
  return grandTotals.find((row) => row.group.trim().startsWith(prefix)) || null
}
