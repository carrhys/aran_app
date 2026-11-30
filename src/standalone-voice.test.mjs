// @vitest-environment node
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { afterEach, expect, it } from 'vitest'

const html = readFileSync(new URL('../public/aran.html', import.meta.url), 'utf8')
const pages = []

afterEach(() => {
  for (const page of pages.splice(0)) page.window.close()
})

function runApp({ supported = true, language = 'en' } = {}) {
  const sessions = []
  const page = new JSDOM(html, {
    url: 'https://aran.example/',
    runScripts: 'dangerously',
    beforeParse(window) {
      window.matchMedia = () => ({ matches: true })
      window.scrollTo = () => {}
      window.localStorage.setItem('aran-language', language)
      if (supported) {
        window.SpeechRecognition = class {
          start() { sessions.push(this) }
          abort() {}
          stop() { this.reply(this.stoppedText) }
          reply(text, isFinal = true) {
            if (text) this.onresult({ resultIndex: 0, results: [{ 0: { transcript: text }, isFinal }] })
            if (isFinal) this.onend()
          }
        }
      }
    },
  })
  pages.push(page)
  const find = (selector) => page.window.document.querySelector(selector)
  function click(selector) {
    const element = find(selector)
    expect(element, selector).toBeTruthy()
    element.click()
  }
  function dictate(field, text) {
    click(`[data-dictate="${field}"]`)
    sessions.at(-1).reply(text)
  }
  async function practiceReview() {
    click('[data-act=practice]')
    click('#play')
    click('[data-act=toCheck]')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(find('#amt')).toBeTruthy()
  }
  return { click, dictate, find, sessions, practiceReview }
}

it('dictates an incident and accepts a spoken phone number, link or username', () => {
  const app = runApp()
  app.click('[data-act=begin]')
  app.dictate('tx', 'I sent 750 rupees after a fake bank call.')
  expect(app.find('#tx').value).toContain('750 rupees')
  app.click('[data-act=toCheck]')
  app.dictate('indicator', 'nine eight seven six five four three two one zero')
  expect(app.find('#indicator').value).toBe('9876543210')
  app.dictate('indicator', 'example dot invalid')
  expect(app.find('#indicator').value).toBe('example.invalid')
  app.dictate('indicator', 'at fake underscore account')
  expect(app.find('#indicator').value).toBe('@fake_account')
  expect(app.find('#indicator-voice-status').textContent).toContain('Please check it')
})

it('updates the rupee amount from speech and allows a full replacement of the review transcript', async () => {
  const app = runApp()
  await app.practiceReview()
  expect(app.find('#amt').value).toBe('750')
  app.dictate('amt', 'five hundred rupees')
  expect(app.find('#amt').value).toBe('500')
  expect(app.find('#tx2').value).toContain('500')
  app.dictate('amt', 'maybe around five or six hundred')
  expect(app.find('#amt').value).toBe('500')
  expect(app.find('#amt-voice-status').textContent).toContain('Say each digit')
  app.dictate('tx2', 'I sent 500 rupees after a fake UPI request.')
  expect(app.find('#tx2').value).toBe('I sent 500 rupees after a fake UPI request.')
})

it.each([
  ['hi', 'पाँच सौ रुपये', 'hi-IN'],
  ['ta', '௫௦௦ ரூபாய்', 'ta-IN'],
])('accepts an amount in %s and starts recognition in the selected speech language', async (language, amount, locale) => {
  const app = runApp({ language })
  await app.practiceReview()
  app.dictate('amt', amount)
  expect(app.sessions.at(-1).lang).toBe(locale)
  expect(app.find('#amt').value).toBe('500')
})

it('waits for final speech after Stop and ignores late results from a different field', async () => {
  const app = runApp()
  await app.practiceReview()
  app.click('[data-dictate=amt]')
  const abandoned = app.sessions.at(-1)
  app.click('[data-dictate=tx2]')
  abandoned.reply('two thousand')
  expect(app.find('#amt').value).toBe('750')
  app.sessions.at(-1).stoppedText = 'I paid 750 rupees after a call.'
  app.click('[data-dictate=tx2]')
  expect(app.find('#tx2').value).toBe('I paid 750 rupees after a call.')
})

it('keeps the field editable when speech recognition is unsupported', () => {
  const app = runApp({ supported: false })
  app.click('[data-act=begin]')
  const textarea = app.find('#tx')
  textarea.value = 'I got a suspicious call.'
  app.click('[data-dictate=tx]')
  expect(app.find('#tx-voice-status').textContent).toContain('Microphone unavailable')
  expect(textarea.value).toBe('I got a suspicious call.')
  expect(textarea.disabled).toBe(false)
})
