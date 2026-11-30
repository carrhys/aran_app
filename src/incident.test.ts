import { describe, expect, it } from 'vitest'
import { DEMO_TRANSCRIPT, MAX_LENGTH, incidentSummary, redactDescription, summaryText, triage, type Incident } from './incident'

const incident: Incident = { description: DEMO_TRANSCRIPT, money: 'yes', access: 'no', demo: true }

describe('incident guidance', () => {
  it('prioritises financial loss even when access was given', () => {
    const result = triage({ ...incident, access: 'yes' })
    expect(result.priority).toBe('Urgent')
    expect(result.steps[0]).toContain('Contact your bank')
    expect(result.steps[1]).toContain('1930')
  })

  it.each([
    ['unsure', 'yes', 'Possible financial fraud'],
    ['no', 'unsure', 'Possible account or device access'],
    ['no', 'yes', 'Possible account or device access'],
    ['no', 'no', 'Suspicious call or message'],
  ] as const)('routes money=%s and access=%s to %s', (money, access, category) => {
    expect(triage({ ...incident, money, access }).category).toBe(category)
  })

  it('offers general precautions for unfamiliar scenarios', () => {
    expect(triage({ ...incident, money: 'no', description: 'I saw a strange warning' }).category).toBe('Other online safety concern')
  })
})

describe('incident summary', () => {
  it('bounds input and removes common secrets, addresses, links and control characters', () => {
    const input = 'I spent 500. UPI PIN: 0012, OTP was 554433; Password = B!rd. 1234-5678-9012 me@example.com https://example.com \u202E'
    expect(redactDescription(input)).toBe('I spent 500. UPI PIN [hidden], OTP [hidden]; Password [hidden] [number hidden] [email hidden] [link hidden]')
    expect(redactDescription('x'.repeat(MAX_LENGTH + 1))).toHaveLength(MAX_LENGTH)
  })

  it('includes structured fields, practice label and next steps in the export', () => {
    const text = summaryText(incidentSummary(incident))
    expect(text).toContain('ARAN practice incident summary')
    expect(text).toContain('Money sent or taken: Yes')
    expect(text).toContain(DEMO_TRANSCRIPT)
    expect(text).toContain('1. Contact your bank')
  })
})
