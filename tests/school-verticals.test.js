import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  chartVerticals,
  collectUrls,
  headlineFrom,
  linkParts,
  parseTotalsCsv,
  parseTradeCsv,
} from '../src/lib/schoolVerticals.js'

const trade = parseTradeCsv(readFileSync(new URL('../src/data/trade-tam.csv', import.meta.url), 'utf8'))
const totals = parseTotalsCsv(readFileSync(new URL('../src/data/grand-totals.csv', import.meta.url), 'utf8'))

describe('school vertical research', () => {
  it('keeps the headline counts from the CSVs', () => {
    const headline = headlineFrom(totals, trade)
    assert.equal(headline.privateSchools, 2015)
    assert.equal(headline.students, 819312)
    assert.equal(headline.forProfitSchools, 1839)
    assert.equal(headline.forProfitStudents, 733054)
    assert.equal(headline.healthSchools, 3492)
    assert.equal(headline.healthPublic, 1726)
    assert.equal(headline.healthNonprofit, 921)
    assert.equal(headline.healthForProfit, 845)
    assert.equal(headline.healthPrivate, 1766)
    assert.equal(totals.length, 7)
    assert.equal(trade.length, 34)
  })

  it('keeps a blank enrollment blank', () => {
    const row = totals.find((item) => item.group.trim() === 'of which for-profit')
    assert.equal(row.institutions, 1477)
    assert.equal(row.enrollment, null)
  })

  it('charts program verticals by for-profit credentials and leaves the health rollups in the table', () => {
    const bars = chartVerticals(trade)
    assert.equal(bars.some((row) => row.vertical.startsWith('ALL health')), false)
    assert.equal(bars.some((row) => row.vertical.startsWith('Health professions sub-bacc')), false)
    assert.equal(bars[0].vertical.startsWith('Cosmetology'), true)
    assert.equal(bars[0].compForprofit, 110675)
    assert.equal(bars.some((row) => row.vertical.startsWith('CDL')), false)
    const hygiene = trade.find((row) => row.vertical.startsWith('Dental hygiene'))
    const assisting = trade.find((row) => row.vertical.startsWith('Dental assisting'))
    assert.deepEqual(
      [hygiene.instTotal, hygiene.instPublic, hygiene.instNonprofit, hygiene.instForprofit],
      [334, 280, 22, 32],
    )
    assert.deepEqual(
      [assisting.instTotal, assisting.instPublic, assisting.instNonprofit, assisting.instForprofit],
      [545, 294, 14, 237],
    )
  })

  it('keeps every source URL', () => {
    const urls = trade.flatMap((row) => collectUrls(row.source))
    assert.ok(urls.includes('https://nces.ed.gov/ipeds/datacenter/data/C2024_A.zip'))
    assert.ok(urls.includes('https://tpr.fmcsa.dot.gov/'))
    assert.ok(urls.includes('https://www.cvta.org/post/fmcsa-releases-first-batch-of-data-on-eldt-s-training-provider-registry-at-cvta-event'))
    assert.ok(urls.includes('https://naccas.org/what-is-naccas'))
    assert.ok(urls.includes('https://surveys.ope.ed.gov/erecognition/api/public-documents/files/staff/49/1179/html/final'))
    const linked = linkParts(trade[0].source).filter((part) => part.type === 'link').map((part) => part.href)
    assert.deepEqual(linked, ['https://nces.ed.gov/ipeds/datacenter/data/C2024_A.zip'])
    const schools = linkParts('Chamberlain (chamberlain.edu); Galen (galencollege.edu)')
      .filter((part) => part.type === 'link')
      .map((part) => part.href)
    assert.deepEqual(schools, ['https://chamberlain.edu', 'https://galencollege.edu'])
  })
})
