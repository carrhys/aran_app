export const MAX_LENGTH = 1500
export const DEMO_TRANSCRIPT = 'Someone called pretending to be from my bank. They sent me a link and I made a UPI payment of 750 rupees today.'

export type Answer = 'yes' | 'no' | 'unsure'
export const answerLabels: Record<Answer, string> = { yes: 'Yes', no: 'No', unsure: 'Not sure' }

export interface Incident {
  description: string
  money: Answer
  access: Answer
  demo: boolean
  amount?: string
}

export function cleanDescription(value: string) {
  return value
    .slice(0, MAX_LENGTH)
    .normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/gu, '')
    .trim()
}

export function redactDescription(value: string) {
  return cleanDescription(value)
    .replace(/\b(password|passcode|(?:upi |card |atm )?pin|otp|one[- ]time (?:code|password)|(?:bank )?account (?:number|no\.?))\s*(?:(?:is|was|are)\s+|[:=]\s*|\s+(?=[a-z]*\d))[\p{L}\d_!@#$%^&*+./-]+/giu, '$1 [hidden]')
    .replace(/\b\d(?:[ -]?\d){8,18}\b/gu, '[number hidden]')
    .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, '[email hidden]')
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>]+/gi, '[link hidden]')
}

export function triage(incident: Incident) {
  const { money, access, description } = incident
  if (money === 'yes') return {
    title: 'Act now to protect your money', category: 'Suspected financial fraud', priority: 'Urgent',
    steps: [
      'Contact your bank or payment provider now using the number on your card or in its official app. Ask them to secure your account and report the payment.',
      'In India, call 1930 right away and follow the instructions to report at cybercrime.gov.in.',
      'Keep the payment reference, messages, and screenshots for your bank or the police. Stop talking to the person who contacted you.',
    ],
  }

  if (money === 'unsure') return {
    title: 'Check whether money moved', category: 'Possible financial fraud', priority: 'Check now',
    steps: [
      'Open your bank or payment app directly. Look for payments or withdrawals you did not make.',
      'If money went out, call your bank or payment provider immediately. In India, also call 1930.',
      'If you shared a password or gave someone access, contact the affected service through its official app or website and secure the account from a trusted device.',
    ],
  }

  if (access !== 'no') return {
    title: 'Secure your account now', category: 'Possible account or device access', priority: 'Act now',
    steps: [
      'If someone is controlling your screen, disconnect that device from the internet and use another trusted device for the next steps.',
      'Open the affected service through its official app or website. Change the password, sign out other devices, and turn on two-step verification where available.',
      'If banking details or a payment code were shared, contact your bank now using its official number. Check for payments you do not recognise.',
    ],
  }

  const suspiciousContact = /\b(?:links?|messages?|calls?|called|texts?|sms|email|whatsapp|qr)\b/i.test(description)
  return {
    title: suspiciousContact ? 'Stop and verify the message' : 'Pause and check what happened',
    category: suspiciousContact ? 'Suspicious call or message' : 'Other online safety concern',
    priority: 'Take precautions',
    steps: [
      'Stop replying. Leave links, attachments, and payment requests unopened.',
      'If the person claims to represent an organisation, check by opening its official app or calling a number you already trust.',
      'Save relevant messages or screenshots. If you find an unexpected payment or account change, get help from your bank or the affected service right away.',
    ],
  }
}

export function incidentSummary(incident: Incident) {
  const result = triage(incident)
  return {
    title: incident.demo ? 'ARAN practice incident summary' : 'ARAN incident summary',
    fields: [
      ['Incident type', result.category],
      ['Priority', result.priority],
      ['Money sent or taken', answerLabels[incident.money]],
      ['Details shared or access given', answerLabels[incident.access]],
      ...(incident.amount ? [['Amount mentioned', `₹${incident.amount}`]] : []),
      ['What happened', redactDescription(incident.description) || 'No description provided'],
    ],
    steps: result.steps,
  }
}

export function summaryText(summary: ReturnType<typeof incidentSummary>) {
  return [summary.title, '', ...summary.fields.map(([label, value]) => `${label}: ${value}`), '',
    'Suggested next steps', ...summary.steps.map((step, index) => `${index + 1}. ${step}`)].join('\n')
}
