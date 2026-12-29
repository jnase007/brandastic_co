import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isJustinOrSandy } from '../src/lib/pageAccess.js'
import {
  TEAM_WORKFLOWS_PATH,
  hoursLabel,
  memberFromDb,
  membersInGroup,
  readinessCounts,
  teamWorkflowsApiForPage,
  workflowPatchToDb,
} from '../src/lib/teamWorkflows.js'
import {
  TEAM_WORKFLOW_PLACEHOLDER,
  TEAM_WORKFLOW_STARTER,
  seedContainsPayData,
  seedSellingToAi,
  seedTeamWorkflows,
} from '../src/lib/teamWorkflowsSeed.js'

describe('team workflows access and seed', () => {
  it('lives in the Team section path and reuses the Justin and Sandy rule', () => {
    assert.equal(TEAM_WORKFLOWS_PATH, '/team/workflows')
    assert.equal(isJustinOrSandy({ email: 'justin@brandastic.com' }, { role: 'admin' }), true)
    assert.equal(isJustinOrSandy({ email: 'sandy@brandastic.com' }, { role: 'admin' }), true)
    assert.equal(isJustinOrSandy({ email: 'erin@brandastic.com' }, { role: 'team' }), false)
    assert.equal(isJustinOrSandy({ email: 'maxwell.gilbert@brandastic.com' }, { role: 'team' }), false)
  })

  it('seeds employees and contractors separately, keeps hours blank, and does not invent TBD duties', () => {
    const members = seedTeamWorkflows()
    assert.deepEqual(membersInGroup(members, 'employee').map((member) => member.name), [
      'Justin Nassie',
      "Samantha O'Leary",
      'Sandy Ortiz',
      'Aimee McAfee',
      'Stacy Williams',
      'Maxwell Gilbert',
      'Chloe Uyehara',
    ])
    assert.deepEqual(membersInGroup(members, 'contractor').map((member) => member.name), [
      'Erin',
      'Megan',
      'Melissa',
      'CJ',
      'Cory',
      'Jonathan',
      'Allison',
    ])
    const erin = members.find((member) => member.name === 'Erin')
    assert.equal(erin.memberGroup, 'contractor')
    assert.equal(erin.email, 'erin@brandastic.com')
    assert.match(erin.roleTitle, /QuickBooks \/ bookkeeping/)
    assert.match(erin.notes, /QuickBooks work the bot can likely take over/)
    assert.equal(erin.workflows.some((workflow) => workflow.workflow === 'Follows up with inbound leads'), true)
    assert.equal(erin.workflows.some((workflow) => workflow.workflow === 'Answers the office phone and routes callers'), true)
    assert.equal(erin.workflows.some((workflow) => workflow.workflow === 'RFP step 3: reviews RFPs and gets insurance certificates etc.'), true)
    const pnl = erin.workflows.find((workflow) => workflow.workflow === 'Monthly P&L review')
    assert.equal(pnl.aiAgentPlan, 'Agent ties all accounts to statements, drafts the monthly P&L with variance notes vs prior month for Erin/Justin review.')
    const retainer = erin.workflows.find((workflow) => workflow.workflow === 'Monthly retainer invoice check')
    assert.equal(retainer.frequency, 'Monthly, by the 1st')
    assert.equal(retainer.automationReadiness, 'Ready now')
    assert.match(retainer.aiAgentPlan, /brand_care_roster/)
    assert.equal(erin.workflows.every((workflow) => workflow.hoursPerMonth === ''), true)
    const melissa = members.find((member) => member.name === 'Melissa')
    assert.equal(melissa.memberGroup, 'contractor')
    assert.equal(melissa.workflows.some((workflow) => workflow.workflow === 'RFP step 2: sets up RFP from past RFPs'), true)
    for (const name of ['Stacy Williams', 'Maxwell Gilbert', 'Chloe Uyehara']) {
      const person = members.find((member) => member.name === name)
      assert.equal(person.workflows.length, 1)
      assert.equal(person.workflows[0].workflow, TEAM_WORKFLOW_PLACEHOLDER)
      assert.equal(person.workflows[0].isPlaceholder, true)
    }
    for (const name of ['Megan', 'CJ', 'Cory', 'Jonathan']) {
      const person = members.find((member) => member.name === name)
      assert.equal(person.memberGroup, 'contractor')
      assert.equal(person.workflows[0].status, TEAM_WORKFLOW_STARTER)
      assert.equal(person.workflows[0].isStarter, true)
    }
    const cj = members.find((member) => member.name === 'CJ')
    const cory = members.find((member) => member.name === 'Cory')
    assert.equal(cj.workflows.some((workflow) => workflow.workflow === 'Get named in AI answers'), true)
    assert.equal(cj.workflows.some((workflow) => workflow.workflow === 'Agent-readable site'), true)
    assert.equal(cj.workflows.some((workflow) => workflow.workflow === 'Measure AI visibility'), true)
    assert.equal(cory.workflows.some((workflow) => workflow.workflow === 'Agent-readable site'), true)
    assert.equal(cory.workflows.some((workflow) => workflow.workflow === 'Agent-actionable booking and audit requests'), true)
    const allison = members.find((member) => member.name === 'Allison')
    assert.equal(allison.memberGroup, 'contractor')
    assert.equal(allison.roleTitle, 'Payroll, $600 per month')
    assert.match(allison.notes, /\$600 per month/)
    assert.match(allison.notes, /AI opportunity \(later, not now\): the bot could pull Tempo hours and prepare payroll, which could replace the \$600\/mo service\./)
    assert.equal(allison.workflows.length, 1)
    assert.match(allison.workflows[0].workflow, /Contractors Payroll Hours/)
    assert.equal(allison.workflows[0].frequency, 'Every pay period')
    assert.equal(allison.workflows[0].hoursPerMonth, '')
    assert.match(allison.workflows[0].aiAgentPlan, /Agent pulls Tempo contractor hours/)
    assert.equal(allison.workflows[0].automationReadiness, 'Needs setup')
    assert.equal(seedSellingToAi().length, 4)
    assert.equal(seedSellingToAi()[0].readiness, 'In progress')
    assert.equal(seedContainsPayData(), false)
  })

  it('counts workflows by labeled readiness', () => {
    const seeded = seedTeamWorkflows()
    const counts = readinessCounts(seeded)
    assert.equal(counts.total, 33)
    assert.equal(counts.readyNow, 4)
    assert.equal(counts.needsSetup, 23)
    assert.equal(seeded.some((member) => member.name === 'Clara'), false)
    assert.equal(counts.keepHuman, 2)
    assert.equal(counts.inProgress, 1)
    assert.equal(counts.unset, 3)
    assert.equal(hoursLabel(''), 'Blank until known')
  })

  it('maps database rows and keeps preview mode on seed data', () => {
    const member = memberFromDb({
      id: 'm1',
      sort_order: 0,
      name: 'Erin',
      email: 'erin@brandastic.com',
      role_title: 'Bookkeeping and admin',
      notes: '',
      member_group: 'contractor',
      team_workflows: [
        {
          id: 'w1',
          member_id: 'm1',
          sort_order: 0,
          workflow: 'Books',
          frequency: 'Monthly',
          tools_used: 'QuickBooks',
          hours_per_month: '',
          ai_agent_plan: 'Tie accounts',
          automation_readiness: 'Ready now',
          status: 'Not started',
          is_placeholder: false,
          is_starter: false,
        },
      ],
    })
    assert.equal(member.memberGroup, 'contractor')
    assert.equal(member.workflows[0].toolsUsed, 'QuickBooks')
    assert.deepEqual(workflowPatchToDb({ hoursPerMonth: '', automationReadiness: 'Needs setup' }), {
      hours_per_month: '',
      automation_readiness: 'Needs setup',
    })
    assert.equal(teamWorkflowsApiForPage({ preview: true, client: {} }).mode, 'seed')
  })
})
