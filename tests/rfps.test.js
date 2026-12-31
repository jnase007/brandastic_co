import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { educationRfps, expectedRfps, sharedRfpDocs } from '../src/data/educationRfps.js'
import { nonEducationMarketingRfps } from '../src/data/nonEducationMarketingRfps.js'
import {
  calendarDaysUntil,
  countRfpsBySector,
  countRfpsByWorkType,
  rfpSector,
  decorateRfp,
  isNonWordpressWebsite,
  notAFitLabel,
  platformLabel,
  formatCountdown,
  formatExpectedWindow,
  groupDocEntries,
  groupEventsByDate,
  groupRfpDocs,
  isPastDue,
  matchesRfpFilters,
  monthMatrix,
  pacificClock,
  pacificEndOfDay,
  parseMonthWindow,
  shiftMonth,
  summarizeRfps,
  upcomingEvents,
  urgencyForDays,
  workTypeLabel,
} from '../src/lib/rfps.js'

const dec3 = new Date(2026, 11, 3, 15, 0, 0)

describe('education RFP tracker', () => {
  it('lists the recorded solicitations with the recorded deadlines', () => {
    assert.equal(educationRfps.length, 39)
    const byId = Object.fromEntries(educationRfps.map((rfp) => [rfp.id, rfp]))
    assert.equal(byId['longwood-lu214-27-008'].dueDate, '2026-12-11')
    assert.equal(byId['longwood-lu214-27-008'].dueTimePt, '11:00 AM PT')
    assert.equal(byId['rio-hondo-2125'].dueTimePt, '2:30 PM PT')
    assert.equal(byId['uthsc-pharmacy-bid1000359'].dueDate, '2026-12-21')
    assert.equal(byId['uthsc-pharmacy-bid1000359'].dueTimePt, '4:00 PM PT')
    assert.equal(byId['tamusa-rfp-27-4013'].dueTimePt, '12:00 PM PT')
    assert.equal(byId['suny-albany-2140160'].dueDate, '2027-01-07')
    assert.equal(byId['suny-albany-2140160'].dueTimePt, '11:30 AM PT')
    assert.equal(byId['dsu-27001-marketing'].dueTimePt, '3:00 PM PT')
    assert.equal(byId['umd-bpm059967'].dueDate, '2027-01-15')
    assert.equal(byId['umd-bpm059967'].dueTimePt, '12:00 PM PT')
    assert.equal(byId['poudre-27-62f-001'].dueTimePt, '1:00 PM PT')
    assert.equal(byId['uic-ewm198'].dueTimePt, '12:00 PM PT')
    assert.equal(byId['katy-rfp-2606ab'].dueDate, '2027-01-04')
    assert.equal(byId['katy-rfp-2606ab'].dueTimePt, '12:00 PM PT')
    assert.equal(byId['usc-gs-rfp-270086-01'].dueTimePt, '8:00 AM PT')
    assert.equal(byId['garrison-rfp-2026-111601'].dueDate, '2027-01-11')
    assert.equal(pacificClock(byId['longwood-lu214-27-008'].dueAt), '11:00 AM PST')
    assert.equal(pacificClock(byId['rio-hondo-2125'].dueAt), '2:30 PM PST')
    assert.equal(pacificClock(byId['usc-gs-rfp-270086-01'].dueAt), '8:00 AM PST')
  })

  it('keeps the known buyers and the recorded workflow statuses', () => {
    const byId = Object.fromEntries(educationRfps.map((rfp) => [rfp.id, rfp]))
    assert.deepEqual(byId['longwood-lu214-27-008'].contact, {
      name: 'Crystal Havens',
      email: 'havenscl@longwood.edu',
      phone: '434-395-2316',
    })
    assert.equal(byId['longwood-lu214-27-008'].status, 'Submitted')
    assert.match(byId['longwood-lu214-27-008'].notes, /Submitted in eVA on December 11, 2026/)
    assert.equal(byId['tamusa-rfp-27-4013'].contact.email, 'ctoler@tamu.edu')
    assert.equal(byId['tamusa-rfp-27-4013'].contact.phone, '(979) 845-5887')
    assert.match(byId['tamusa-rfp-27-4013'].notes, /VSM\/XLEagle/)
    assert.equal(byId['tamusa-rfp-27-4013'].status, 'Reviewing')
    assert.equal(byId['katy-rfp-2606ab'].status, 'In progress')
    assert.equal(byId['garrison-rfp-2026-111601'].status, 'In progress')
    assert.equal(byId['suny-albany-2140160'].contact.email, 'kurure-cruz@albany.edu')
    assert.equal(byId['dsu-27001-marketing'].contact.email, 'Andrew.Sogn@dsu.edu')
    assert.equal(byId['umich-ross-rfp-0012471'].contact.email, 'pricejff@umich.edu')
    assert.ok(byId['longwood-lu214-27-008'].registrations.includes('SWaM'))
    assert.ok(byId['suny-albany-2140160'].registrations.includes('MWBE'))
    assert.ok(byId['rio-hondo-2125'].registrations.includes('PlanetBids'))
    assert.ok(byId['longwood-lu214-27-008'].registrations.includes('eVA'))
  })

  it('counts days left from a fixed today and colors the window', () => {
    assert.equal(urgencyForDays(10), 'red')
    assert.equal(urgencyForDays(11), 'amber')
    assert.equal(urgencyForDays(30), 'amber')
    assert.equal(urgencyForDays(31), 'green')
    const summary = summarizeRfps(educationRfps, dec3)
    assert.equal(summary.open.length, 39)
    assert.equal(summary.closed.length, 0)
    assert.deepEqual(summary.dueSoon.map((rfp) => rfp.shortName), ['Longwood', 'Rio Hondo'])
    assert.deepEqual(summary.inProgress.map((rfp) => rfp.shortName), ['Katy ISD', 'Garrison', 'Pitt', 'Cabrillo'])
    assert.equal(summary.next.shortName, 'Longwood')
    const days = Object.fromEntries(summary.open.map((rfp) => [rfp.id, rfp.daysLeft]))
    assert.equal(days['longwood-lu214-27-008'], 8)
    assert.equal(days['uthsc-pharmacy-bid1000359'], 18)
    assert.equal(days['tamusa-rfp-27-4013'], 19)
    assert.equal(days['katy-rfp-2606ab'], 32)
    assert.equal(days['suny-albany-2140160'], 35)
    assert.equal(days['poudre-27-62f-001'], 35)
    assert.equal(days['uic-ewm198'], 36)
    assert.equal(days['usc-gs-rfp-270086-01'], 36)
    assert.equal(days['dsu-27001-marketing'], 39)
    assert.equal(days['garrison-rfp-2026-111601'], 39)
    assert.equal(days['umd-bpm059967'], 43)
    assert.equal(days['umich-ross-rfp-0012471'], 57)
    assert.equal(decorateRfp(educationRfps[0], dec3).urgency, 'red')
    assert.equal(decorateRfp(educationRfps[2], dec3).urgency, 'amber')
    assert.equal(decorateRfp(educationRfps[11], dec3).urgency, 'green')
  })

  it('puts a proposal in Closed once its deadline instant has passed', () => {
    const justAfterLongwood = new Date('2026-12-11T19:00:01.000Z')
    assert.equal(isPastDue(educationRfps[0], justAfterLongwood), true)
    assert.equal(isPastDue(educationRfps[1], justAfterLongwood), false)
    const summary = summarizeRfps(educationRfps, justAfterLongwood)
    assert.deepEqual(summary.closed.map((rfp) => rfp.shortName), ['Longwood'])
    assert.equal(summary.open.length, 38)
    assert.equal(summary.next.shortName, 'Rio Hondo')
  })

  it('includes the known pre-proposal and question dates on the timeline', () => {
    const groups = groupEventsByDate(upcomingEvents(educationRfps, dec3))
    const on = (iso) => groups.find((group) => group.date === iso)
    assert.deepEqual(on('2026-12-08').items.map((item) => item.shortName), ['Katy ISD'])
    assert.equal(on('2026-12-08').urgency, 'red')
    assert.deepEqual(on('2026-12-09').items.map((item) => item.shortName).sort(), ['UMD', 'USC'])
    assert.equal(on('2026-12-11').items.length, 2)
    assert.equal(on('2026-12-15').items.some((item) => item.shortName === 'Coast CCD'), false)
    assert.equal(on('2026-12-11').urgency, 'red')
    assert.deepEqual(on('2026-12-14').items.map((item) => item.shortName).sort(), ['Katy ISD', 'UMD'])
    assert.equal(on('2026-12-14').urgency, 'amber')
    const poudreQuestions = on('2026-12-15').items.find((item) => item.shortName === 'Poudre')
    assert.equal(poudreQuestions.timeLabel, '2:00 PM MST · 1:00 PM PT')
    assert.equal(groups.some((group) => group.date === '2026-12-02'), false)
    assert.equal(formatCountdown('2026-12-11T19:00:00.000Z', new Date('2026-12-03T19:00:00.000Z')), '8d 0h')
  })

  it('links each RFP to its Drive docs and keeps local-only files off the page data', () => {
    const byId = Object.fromEntries(educationRfps.map((rfp) => [rfp.id, rfp]))
    for (const rfp of educationRfps) {
      assert.ok(Array.isArray(rfp.docs))
      assert.equal(rfp.localOnly, undefined)
      for (const doc of rfp.docs) {
        assert.deepEqual(Object.keys(doc).sort(), ['title', 'type', 'url'])
        assert.ok(doc.title)
        assert.ok(doc.url)
        assert.equal(doc.url, doc.url.trim())
      }
    }
    assert.equal(JSON.stringify(educationRfps).includes('/workspace/'), false)
    assert.equal(byId['longwood-lu214-27-008'].docs.length, 6)
    assert.equal(byId['longwood-lu214-27-008'].docs[0].type, 'response draft')
    assert.equal(byId['longwood-lu214-27-008'].docs[0].url, 'https://docs.google.com/document/d/1aZn6Q0FnpzDZB_W7XGfWyJKG93jpSa8YhDoUsC-NOAs/edit')
    assert.equal(byId['longwood-lu214-27-008'].folder, 'https://drive.google.com/drive/folders/1IwEa6a7j8xAKIntO8uNpdDFuNr7eBRll')
    assert.equal(byId['tamusa-rfp-27-4013'].docs.length, 2)
    assert.equal(byId['tamusa-rfp-27-4013'].docs[0].url, 'https://www.canva.com/design/DAHctCH-rRs/edit')
    assert.equal(byId['tamusa-rfp-27-4013'].folder, 'https://drive.google.com/drive/folders/1IY87SWZ1WxvxQt-QAm33AoDd-3JVUrKx')
    assert.equal(byId['katy-rfp-2606ab'].docs.length, 16)
    assert.equal(byId['katy-rfp-2606ab'].docs.filter((doc) => doc.type === 'forms').length, 11)
    assert.equal(byId['katy-rfp-2606ab'].folder, 'https://drive.google.com/drive/folders/1dJ1q4OILrr7weCGIMqWbYstHELMzB_mv')
    assert.equal(byId['dsu-27001-marketing'].folder, 'https://drive.google.com/drive/folders/1diE-_2jCMdcmX6JodZn6qy2guVcAxBGF')
    assert.equal(
      byId['katy-rfp-2606ab'].docs.find((doc) => doc.title === 'Katy ISD response working folder').url,
      'https://drive.google.com/drive/folders/1dJ1q4OILrr7weCGIMqWbYstHELMzB_mv',
    )
    assert.equal(byId['rio-hondo-2125'].docs.length, 0)
    assert.equal(byId['rio-hondo-2125'].folder, undefined)
    assert.equal(byId['garrison-rfp-2026-111601'].docs.length, 0)
    assert.equal(byId['garrison-rfp-2026-111601'].folder, 'https://drive.google.com/drive/folders/1WBNIj9SoFIOYg4NWZ53exuhxRlOl9FxU')

    const longwood = groupRfpDocs(byId['longwood-lu214-27-008'])
    assert.deepEqual(longwood.map((group) => group.label), ['RFP document', 'Response draft', 'Deck', 'Pricing', 'Forms', 'Folder'])
    assert.equal(longwood.find((group) => group.label === 'Response draft').docs.length, 2)
    assert.equal(longwood.find((group) => group.label === 'Folder').docs[0].title, 'Longwood folder')
    assert.equal(longwood.every((group) => group.collapsed === false), true)

    const katy = groupRfpDocs(byId['katy-rfp-2606ab'])
    assert.equal(katy[0].label, 'Response draft')
    assert.equal(katy[0].docs[0].title, 'Brandastic – Katy ISD RFP 2606AB Response (DRAFT)')
    assert.equal(katy[0].docs[0].url, 'https://docs.google.com/document/d/1wDdWb9xEegn9BZLKa0cePZzw_r5pQ0EjCas3390jxBk/edit')
    assert.equal(katy.find((group) => group.label === 'Questions').docs[0].url, 'https://docs.google.com/document/d/1uo87FB4iUag-hYDR0BOc6B-785JXiCDvoD9CPWu4DxA/edit')
    assert.equal(JSON.stringify(byId['katy-rfp-2606ab']).includes('11sYLspXeY_Lm0lCy3P8c3z_C81nrvL4YBD5zm_8Qy9c'), false)
    assert.equal(JSON.stringify(byId['katy-rfp-2606ab']).includes('1WyuBZQ0Z4Kpqc0CM8f4zDnekvGj2iGjUbd-Uk4I7cFw'), false)
    assert.equal(katy.find((group) => group.label === 'Forms').docs.length, 11)
    assert.equal(katy.find((group) => group.label === 'Forms').collapsed, true)
    assert.equal(katy.find((group) => group.label === 'Questions').docs.length, 1)
    assert.equal(katy.find((group) => group.label === 'Folder').docs.length, 1)
    assert.equal(katy.find((group) => group.label === 'Folder').docs[0].title, 'Katy ISD response working folder')

    const dropped = groupRfpDocs({
      shortName: 'Sample',
      docs: [
        { title: 'Kept', url: 'https://example.com/a', type: 'deck' },
        { title: 'Missing', url: null, type: 'forms' },
        { title: '', url: 'https://example.com/empty', type: 'pricing' },
      ],
      folder: 'https://drive.google.com/drive/folders/abc',
    })
    assert.deepEqual(dropped.map((group) => [group.label, group.docs.length]), [['Deck', 1], ['Folder', 1]])

    const shared = groupDocEntries(sharedRfpDocs)
    assert.deepEqual(shared.map((group) => [group.label, group.docs.length]), [
      ['Folder', 1],
    ])
    assert.equal(sharedRfpDocs[0].title, 'Brandastic Education RFPs 2027 (top Drive folder)')
    assert.equal(sharedRfpDocs[0].url, 'https://drive.google.com/drive/folders/0AGpPJ-xd6EmcUk9PVA')
    assert.equal(sharedRfpDocs.some((doc) => doc.url == null), false)
    assert.equal(JSON.stringify(sharedRfpDocs).includes('RFP Response Template'), false)
    assert.equal(JSON.stringify(sharedRfpDocs).includes('School Target List'), false)
    assert.equal(JSON.stringify(sharedRfpDocs).includes('RonaldReagan'), false)
    assert.equal(JSON.stringify(sharedRfpDocs).includes('Brandastic_RFP_TEMPLATE'), false)
  })

  it('adds the 2027 open solicitations and keeps expected leads off the deadline calendar', () => {
    const byId = Object.fromEntries(educationRfps.map((rfp) => [rfp.id, rfp]))
    assert.equal(byId['nc-state-poole-63-kgs1208619'].dueTimePt, '11:00 AM PT')
    assert.equal(pacificClock(byId['nc-state-poole-63-kgs1208619'].dueAt), '11:00 AM PST')
    assert.equal(byId['cpcc-88-270002-ph'].dueDate, '2027-02-19')
    assert.equal(pacificClock(byId['cpcc-88-270002-ph'].dueAt), '11:00 AM PST')
    assert.equal(byId['arizona-rfx0000043'].dueTimeLocal, '2:00 PM MST (4:00 PM EST on BidNet)')
    assert.equal(byId['arizona-rfx0000043'].milestones[0].date, '2027-01-06')
    assert.match(byId['arizona-rfx0000043'].notes, /search summary/)
    assert.equal(byId['dallas-isd-sw-250461'].milestones[0].date, '2026-12-16')
    assert.equal(byId['eastpointe-enrollment-growth'].dueTimePt, 'Not stated')
    assert.match(byId['wku-10478'].notes, /Unverified time/)
    assert.match(byId['enmu-rfp-388'].notes, /Unverified time/)
    assert.match(byId['uw-madison-2027-uwmsn-01537'].notes, /Unverified time/)
    assert.equal(byId['eos-website-rfq'].solicitationNumber, 'Not shown (login-gated on GovCB)')
    assert.equal(byId['jmu-rfp-133169-0'].agency, 'James Madison University')
    assert.equal(byId['jmu-rfp-133169-0'].title, 'KLM-1265 International Student Recruitment & Marketing Services')
    assert.equal(byId['jmu-rfp-133169-0'].solicitationNumber, 'RFP 133169-0 (IV133169)')
    assert.equal(byId['jmu-rfp-133169-0'].dueDate, '2027-01-28')
    assert.equal(byId['jmu-rfp-133169-0'].dueTimeLocal, '2:00 PM EST')
    assert.equal(byId['jmu-rfp-133169-0'].dueTimePt, '11:00 AM PT')
    assert.equal(pacificClock(byId['jmu-rfp-133169-0'].dueAt), '11:00 AM PST')
    assert.equal(byId['jmu-rfp-133169-0'].contact.name, 'Krista McDaniel')
    assert.equal(byId['jmu-rfp-133169-0'].status, 'New')
    assert.match(byId['jmu-rfp-133169-0'].notes, /unconfirmed listing estimate/)
    assert.match(byId['jmu-rfp-133169-0'].scope, /international student recruitment and marketing/)
    assert.ok(byId['jmu-rfp-133169-0'].registrations.includes('eVA'))
    assert.equal(byId['pitt-fy2027-30834-svc'].agency, 'University of Pittsburgh, Office of Admissions and Financial Aid')
    assert.equal(byId['pitt-fy2027-30834-svc'].title, 'Web Design, Development, and Maintenance Services')
    assert.equal(byId['pitt-fy2027-30834-svc'].type, 'University')
    assert.equal(byId['pitt-fy2027-30834-svc'].state, 'PA')
    assert.equal(byId['pitt-fy2027-30834-svc'].solicitationNumber, 'RFP No. FY2027-30834-SVC')
    assert.equal(byId['pitt-fy2027-30834-svc'].dueDate, '2027-02-16')
    assert.equal(byId['pitt-fy2027-30834-svc'].dueTimeLocal, '12:00 PM ET')
    assert.equal(byId['pitt-fy2027-30834-svc'].dueTimePt, '9:00 AM PT')
    assert.equal(pacificClock(byId['pitt-fy2027-30834-svc'].dueAt), '9:00 AM PST')
    assert.equal(byId['pitt-fy2027-30834-svc'].status, 'In progress')
    assert.equal(byId['pitt-fy2027-30834-svc'].fit, 5)
    assert.equal(byId['pitt-fy2027-30834-svc'].contact.email, 'tfc30@pitt.edu')
    assert.match(byId['pitt-fy2027-30834-svc'].notes, /December 31, 2026/)
    assert.match(byId['pitt-fy2027-30834-svc'].scope, /WordPress 7.1/)
    assert.equal(byId['pitt-fy2027-30834-svc'].milestones[0].date, '2027-01-05')
    assert.equal(byId['pitt-fy2027-30834-svc'].milestones[1].date, '2027-01-12')
    assert.equal(byId['cabrillo-rfp-27-01'].agency, 'Cabrillo College')
    assert.equal(byId['cabrillo-rfp-27-01'].title, 'Website Redesign')
    assert.equal(byId['cabrillo-rfp-27-01'].solicitationNumber, 'RFP 27-01')
    assert.equal(byId['cabrillo-rfp-27-01'].state, 'CA')
    assert.equal(byId['cabrillo-rfp-27-01'].dueDate, '2027-01-20')
    assert.equal(byId['cabrillo-rfp-27-01'].dueTimePt, '4:00 PM PT')
    assert.equal(pacificClock(byId['cabrillo-rfp-27-01'].dueAt), '4:00 PM PST')
    assert.equal(byId['cabrillo-rfp-27-01'].status, 'In progress')
    assert.equal(byId['cabrillo-rfp-27-01'].fit, 5)
    assert.equal(byId['cabrillo-rfp-27-01'].contact.email, 'alstrudl@cabrillo.edu')
    assert.equal(byId['cabrillo-rfp-27-01'].milestones[0].date, '2027-01-06')
    assert.equal(byId['cabrillo-rfp-27-01'].value.summary, '$135K base (Brandastic bid)')
    assert.match(byId['cabrillo-rfp-27-01'].value.detail, /\$750\/mo/)
    const added = [
      'shawnee-health-website-redesign',
      'decatur-ga-website-rfp',
      'lake-agassiz-website-rfp',
      'visit-granville-website',
      'leon-valley-rfp-26-012',
      'sussex-county-rfp-27-004',
      'arnold-mo-website-rfp',
      'avon-co-tourism-website',
      'fayetteville-wv-website-rfp',
      'seaford-de-website',
      'bakersfield-rfqp-2026-12',
      'montebello-rfp-27-03',
      'cedar-city-website-host-redesign',
      'dorchester-county-rfp-2027-15',
    ]
    assert.equal(added.length, 14)
    for (const id of added) {
      assert.equal(byId[id].status, 'New')
      assert.deepEqual(byId[id].workTypes, ['websites'])
      assert.ok(byId[id].url.startsWith('https://'))
      assert.ok(byId[id].notes)
      assert.ok(byId[id].fit >= 1 && byId[id].fit <= 5)
    }
    assert.equal(byId['shawnee-health-website-redesign'].platform, 'wordpress')
    assert.equal(byId['lake-agassiz-website-rfp'].platformLabel, 'Open (WordPress likely)')
    assert.equal(byId['decatur-ga-website-rfp'].value.source, 'Stated budget')
    assert.equal(byId['visit-granville-website'].value.source, 'Stated budget')
    assert.equal(byId['avon-co-tourism-website'].dueTimePt, 'Time TBD')
    assert.equal(expectedRfps.length, 10)
    assert.equal(expectedRfps[0].confidence, 'HIGH')
    assert.equal(formatExpectedWindow(expectedRfps[0].expectedMonth), 'January 2027')
    assert.equal(formatExpectedWindow('2027-02 to 2027-04'), 'February–April 2027')
    assert.deepEqual(parseMonthWindow('2027-08 to 2027-10'), ['2027-08', '2027-09', '2027-10'])

    const events = upcomingEvents(educationRfps, dec3)
    assert.equal(events.some((event) => event.shortName === 'NC State'), true)
    assert.equal(events.some((event) => event.shortName === 'Illinois System'), false)
    let month = '2026-12'
    const seen = []
    while (month <= '2027-12') {
      seen.push(month)
      month = shiftMonth(month, 1)
    }
    assert.equal(seen[0], '2026-12')
    assert.equal(seen.at(-1), '2027-12')
    assert.equal(seen.includes('2027-02'), true)
  })

  it('labels a sourced estimated value on every solicitation', () => {
    const byId = Object.fromEntries(educationRfps.map((rfp) => [rfp.id, rfp]))
    const expected = {
      'dsu-27001-marketing': {
        summary: '~$650K/yr all-in (3–5 yrs)',
        detail: '~$650K/yr starting FY28 (~$1.95M initial 3 yrs / ~$3.25M w/ renewals); includes paid media, agency services, production & research (agency fee share not broken out)',
        source: 'Official Q&A',
      },
      'tamusa-rfp-27-4013': {
        summary: '$530.4K fees / 3 yrs (Brandastic bid)',
        detail: 'RFP states no budget. Brandastic proposed $530,400 agency fees over 3 yrs ($164K Yr 1, $183.2K Yrs 2–3; $183.2K/renewal yr; $662,400 expanded tier). Paid media is pass-through at 0% markup.',
        source: 'Brandastic bid',
      },
      'garrison-rfp-2026-111601': {
        summary: '$40K–$61K Yr 1 (Brandastic draft)',
        detail: 'District budget "not established" (1-yr renewable). Brandastic draft: $29.5K Foundation + $1,750/$3,500/$5,250/mo retainer ($40K / $50.5K / $61K Yr 1 w/ 6 retainer mos).',
        source: 'Brandastic draft',
      },
      'uthsc-pharmacy-bid1000359': {
        summary: '~$165K/yr all-in (~$495K / 3 yrs)',
        detail: 'Anticipated ~$165K/yr (Jan 2027–Jan 2030, ~$495K total); agency fee share not broken out.',
        source: 'RFP scope',
      },
      'longwood-lu214-27-008': {
        summary: 'Not stated ($36K–$108K/yr draft retainers)',
        detail: 'RFP states no budget (multi-award, no guaranteed volume, 1 yr + up to 7 renewals). Brandastic Vol 2 draft optional retainers $36K / $72K / $108K/yr.',
        source: 'Brandastic draft',
      },
      'rio-hondo-2125': {
        summary: '$450K total all-in (passed)',
        detail: '$450K total all-in ($50K Mar–Jun 2027 + $200K/yr for FY27-28 & FY28-29); agency fee share not broken out.',
        source: 'Official RFP',
      },
      'cpcc-88-270002-ph': {
        summary: '$1.5M–$2M/yr media spend (fees TBD)',
        detail: 'Media spend ~$1.5M–$2M/yr (up to $3M), 2 yrs + three 1-yr renewals. Media budget only; agency fees not stated.',
        source: 'Media only',
      },
      'umich-ross-rfp-0012471': {
        summary: '~$2.14M/yr net media (fees TBD)',
        detail: '~$2.144M/yr representative net media spend (1 yr starting Jul 2027). Media spend only; agency fees not stated.',
        source: 'Media only',
      },
      'nc-state-poole-63-kgs1208619': {
        summary: '~$500K/yr media spend (fees TBD)',
        detail: 'Est. $500K/yr media; 1-yr term extendable to 5 yrs. Media budget only; agency fees not stated.',
        source: 'Media only',
      },
      'arizona-rfx0000043': {
        summary: 'Est. $35M–$40M / 2 yrs (unconfirmed)',
        detail: 'Third-party listing cites $35M–$40M over 2 yrs (conflicting $420K note); likely mostly media across university units.',
        source: 'Unconfirmed est.',
      },
      'umd-bpm059967': {
        summary: 'Est. $750K–$3.5M (unconfirmed)',
        detail: 'Third-party estimate $750K–$3.5M (3 yrs + two 1-yr renewals); agency fee share unknown.',
        source: 'Unconfirmed est.',
      },
      'suny-albany-2140160': {
        summary: 'Est. $500K–$2M / 5 yrs (unconfirmed)',
        detail: 'Third-party listing cites ~$550K/yr or $500K–$2M over 5 yrs; agency fee share unknown.',
        source: 'Unconfirmed est.',
      },
      'usc-gs-rfp-270086-01': {
        summary: 'Est. $500K–$1.5M (unconfirmed)',
        detail: 'Third-party estimate $500K–$1.5M (Mar 2027–Jun 2028 + renewals); core scope is student-search fulfillment.',
        source: 'Unconfirmed est.',
      },
      'jmu-rfp-133169-0': {
        summary: 'Est. $250K–$2.5M (unconfirmed)',
        detail: 'A public listing estimates $250,000 to $2,500,000; that is an unconfirmed listing estimate, not an official contract value.',
        source: 'Unconfirmed est.',
      },
      'dallas-isd-sw-250461': {
        summary: 'Not stated (prior pool $14M / 5 yrs)',
        detail: 'No new budget stated; prior multi-vendor pool was capped at $14M over 5 yrs shared across vendors.',
        source: 'Prior pool cap',
      },
    }
    const undisclosed = [
      'katy-rfp-2606ab',
      'poudre-27-62f-001',
      'uic-ewm198',
      'eastpointe-enrollment-growth',
      'wku-10478',
      'enmu-rfp-388',
      'uw-madison-2027-uwmsn-01537',
      'eos-website-rfq',
      'pitt-fy2027-30834-svc',
    ]
    expected['cabrillo-rfp-27-01'] = {
      summary: '$135K base (Brandastic bid)',
      detail: '$135,000 base (build plus year-1 support), with optional hosting at $750/mo.',
      source: 'Brandastic bid',
    }
    const notStated = {
      summary: 'Budget not stated',
      detail: 'No budget stated in the solicitation.',
      source: 'Not disclosed',
    }
    expected['shawnee-health-website-redesign'] = {
      summary: 'Budget not stated',
      detail: 'Budget not published.',
      source: 'Not disclosed',
    }
    expected['decatur-ga-website-rfp'] = {
      summary: 'Stated budget: $200,000–$275,000',
      detail: 'Stated budget: $200,000–$275,000 base scope including year-1 maintenance.',
      source: 'Stated budget',
    }
    expected['visit-granville-website'] = {
      summary: 'Stated budget: up to $70,000',
      detail: 'Stated budget: up to $70,000 one-time plus up to $15,000/yr support for years 1–3.',
      source: 'Stated budget',
    }
    expected['avon-co-tourism-website'] = {
      summary: 'Budget not stated (est. $30K–$35K)',
      detail: 'Budget not stated. Third-party estimate $30,000–$35,000.',
      source: 'Unconfirmed est.',
    }
    expected['fayetteville-wv-website-rfp'] = {
      summary: 'Budget not stated (est. $30K–$45K)',
      detail: 'Budget not stated. Estimate $30,000–$45,000.',
      source: 'Unconfirmed est.',
    }
    for (const id of [
      'lake-agassiz-website-rfp',
      'leon-valley-rfp-26-012',
      'sussex-county-rfp-27-004',
      'arnold-mo-website-rfp',
      'seaford-de-website',
      'bakersfield-rfqp-2026-12',
      'montebello-rfp-27-03',
      'cedar-city-website-host-redesign',
      'dorchester-county-rfp-2027-15',
    ]) {
      expected[id] = notStated
    }
    for (const id of undisclosed) {
      expected[id] = {
        summary: 'Budget not disclosed',
        detail: 'No budget stated in public RFP documents.',
        source: 'Not disclosed',
      }
    }
    assert.deepEqual(Object.keys(expected).sort(), educationRfps.map((rfp) => rfp.id).sort())
    for (const [id, value] of Object.entries(expected)) {
      assert.deepEqual(byId[id].value, value)
      assert.equal(byId[id].notes === undefined, false)
    }
  })

  it('builds December 2026 as a Sunday-start month and ends an unknown clock time in Pacific', () => {
    const december = monthMatrix('2026-12')
    assert.equal(december[0], null)
    assert.equal(december[1], null)
    assert.equal(december[2], '2026-12-01')
    assert.equal(december.filter(Boolean).at(-1), '2026-12-31')
    assert.equal(december.length % 7, 0)
    assert.equal(new Date(pacificEndOfDay('2026-12-11')).toISOString(), '2026-12-12T07:59:59.000Z')
  })

  it('tags every RFP with websites, marketing, or both and filters on that field', () => {
    const allowed = new Set(['websites', 'marketing'])
    for (const rfp of educationRfps) {
      assert.ok(Array.isArray(rfp.workTypes) && rfp.workTypes.length > 0, rfp.id)
      assert.equal(rfp.workTypes.every((type) => allowed.has(type)), true, rfp.id)
      assert.equal(new Set(rfp.workTypes).size, rfp.workTypes.length, rfp.id)
      assert.ok(workTypeLabel(rfp))
    }
    const counts = countRfpsByWorkType(educationRfps)
    assert.equal(counts.all, educationRfps.length)
    assert.equal(counts.websites, educationRfps.filter((rfp) => matchesRfpFilters(rfp, { workType: 'websites' })).length)
    assert.equal(counts.marketing, educationRfps.filter((rfp) => rfp.workTypes.includes('marketing')).length)
    assert.equal(counts.both, educationRfps.filter((rfp) => matchesRfpFilters(rfp, { workType: 'websites' }) && rfp.workTypes.includes('marketing')).length)
    assert.deepEqual(educationRfps.find((rfp) => rfp.id === 'eos-website-rfq').workTypes, ['websites'])
    assert.deepEqual(educationRfps.find((rfp) => rfp.id === 'pitt-fy2027-30834-svc').workTypes, ['websites', 'marketing'])
    assert.deepEqual(educationRfps.find((rfp) => rfp.id === 'cabrillo-rfp-27-01').workTypes, ['websites'])
    assert.equal(workTypeLabel(educationRfps.find((rfp) => rfp.id === 'pitt-fy2027-30834-svc')), 'Websites · Marketing')
    assert.equal(educationRfps.filter((rfp) => matchesRfpFilters(rfp, { workType: 'websites' })).every((rfp) => rfp.workTypes.includes('websites')), true)
    assert.equal(educationRfps.filter((rfp) => matchesRfpFilters(rfp, { workType: 'marketing' })).some((rfp) => rfp.id === 'pitt-fy2027-30834-svc'), true)
    assert.equal(educationRfps.filter((rfp) => matchesRfpFilters(rfp, { workType: 'websites' })).some((rfp) => rfp.id === 'eos-website-rfq'), true)
    assert.equal(educationRfps.filter((rfp) => matchesRfpFilters(rfp, { workType: 'websites' })).some((rfp) => rfp.id === 'cabrillo-rfp-27-01'), true)
    assert.equal(educationRfps.filter((rfp) => matchesRfpFilters(rfp, { workType: 'marketing' })).some((rfp) => rfp.id === 'eos-website-rfq'), false)
    assert.equal(matchesRfpFilters(educationRfps[0], { fit: '5', status: 'Submitted', state: 'VA', workType: 'marketing' }), true)
  })

  it('records a platform on every website RFP and hides non-WordPress sites from the Websites filter', () => {
    const allowed = new Set(['wordpress', 'open', 'other', 'unknown'])
    for (const rfp of educationRfps) {
      if (!rfp.workTypes.includes('websites')) {
        assert.equal(rfp.platform, undefined, rfp.id)
        continue
      }
      assert.equal(allowed.has(rfp.platform), true, rfp.id)
      assert.ok(platformLabel(rfp))
    }
    assert.equal(platformLabel(educationRfps.find((rfp) => rfp.id === 'pitt-fy2027-30834-svc')), 'WordPress required')
    assert.equal(platformLabel(educationRfps.find((rfp) => rfp.id === 'cabrillo-rfp-27-01')), 'Open / CMS of our choice')
    assert.equal(platformLabel(educationRfps.find((rfp) => rfp.id === 'eos-website-rfq')), 'Unknown')
    assert.equal(platformLabel(educationRfps.find((rfp) => rfp.id === 'shawnee-health-website-redesign')), 'WordPress required')
    assert.equal(platformLabel(educationRfps.find((rfp) => rfp.id === 'lake-agassiz-website-rfp')), 'Open (WordPress likely)')
    assert.equal(platformLabel(educationRfps.find((rfp) => rfp.id === 'decatur-ga-website-rfp')), 'Open')
    assert.equal(platformLabel(educationRfps.find((rfp) => rfp.id === 'seaford-de-website')), 'Unknown')
    const drupal = { workTypes: ['websites'], platform: 'other', requiredPlatform: 'Drupal' }
    assert.equal(isNonWordpressWebsite(drupal), true)
    assert.equal(notAFitLabel(drupal), 'Not a fit: requires Drupal')
    assert.equal(matchesRfpFilters(drupal, { workType: 'websites' }), false)
    assert.equal(matchesRfpFilters(drupal, { workType: 'all' }), true)
    assert.equal(educationRfps.some((rfp) => isNonWordpressWebsite(rfp)), false)
  })

  it('keeps education RFPs as Education and filters the 17 non-education marketing RFPs', () => {
    assert.equal(nonEducationMarketingRfps.length, 17)
    assert.equal(educationRfps.every((rfp) => rfpSector(rfp) === 'Education'), true)
    assert.equal(nonEducationMarketingRfps.every((rfp) => rfp.sector === 'Non-education'), true)
    assert.equal(nonEducationMarketingRfps.every((rfp) => rfp.status === 'New'), true)
    assert.equal(nonEducationMarketingRfps.every((rfp) => rfp.workTypes.includes('marketing')), true)
    const tracked = [...educationRfps, ...nonEducationMarketingRfps]
    const sectorCounts = countRfpsBySector(tracked)
    assert.equal(sectorCounts.all, 56)
    assert.equal(sectorCounts.education, 39)
    assert.equal(sectorCounts['non-education'], 17)
    const workCounts = countRfpsByWorkType(tracked)
    assert.equal(workCounts.websites, 17)
    assert.equal(workCounts.marketing, 40)
    assert.equal(tracked.filter((rfp) => matchesRfpFilters(rfp, { sector: 'non-education', workType: 'websites' })).length, 0)
    assert.equal(tracked.filter((rfp) => matchesRfpFilters(rfp, { sector: 'non-education', workType: 'marketing' })).length, 17)
    assert.equal(tracked.find((rfp) => rfp.id === 'mtc-lpa-rfq-29368').dueDate, '2027-01-12')
    assert.equal(tracked.find((rfp) => rfp.id === 'puyallup-destination-marketing').fit, 2)
  })
})
