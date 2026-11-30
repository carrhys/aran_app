import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { DEMO_TRANSCRIPT } from './incident'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function button(name: string) {
  return screen.getByRole('button', { name })
}

function choose(answer: string) {
  fireEvent.click(within(screen.getByRole('group', { name: 'Or choose an answer' })).getByRole('radio', { name: answer }))
}

it('completes the demo, preserves a correction, copies the summary and resets', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  render(<App />)
  fireEvent.click(button('Try a demo'))
  const editor = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Review your words' })
  expect(editor.value).toBe(DEMO_TRANSCRIPT)
  const examples = () => within(screen.getByRole('group', { name: 'Try a sample voice reply' }))
  fireEvent.click(examples().getByRole('button', { name: 'Change amount to 500' }))
  expect(editor.value).toContain('₹500')
  fireEvent.click(examples().getByRole('button', { name: 'Looks right' }))
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Was money sent or taken?' }))
  fireEvent.click(examples().getByRole('button', { name: 'Yes' }))
  expect(screen.getAllByRole('link', { name: /call 1930/i }).every((link) => link.getAttribute('href') === 'tel:1930')).toBe(true)
  fireEvent.click(examples().getByRole('button', { name: 'No' }))
  expect(screen.getByRole('heading', { name: 'Act now to protect your money' })).toBeTruthy()
  fireEvent.click(examples().getByRole('button', { name: 'Make my summary' }))
  expect(screen.getByRole('heading', { name: 'Practice incident summary' })).toBeTruthy()
  fireEvent.click(button('Copy summary'))
  expect(await screen.findByText('Summary copied.')).toBeTruthy()
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Amount mentioned: ₹500'))
  fireEvent.click(button('Clear and start over'))
  expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('')
})

it('accepts typed input after a denied microphone and renders input as text', () => {
  class DeniedRecognition {
    onerror!: (event: { error: string }) => void
    onend!: () => void
    start() { this.onerror({ error: 'not-allowed' }); this.onend() }
  }
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('SpeechRecognition', DeniedRecognition)
  render(<App />)
  fireEvent.click(button('Tap to speak'))
  expect(screen.getByText(/Microphone access was blocked/)).toBeTruthy()
  fireEvent.click(button('Continue'))
  expect(screen.getByRole('alert').textContent).toContain('Say or type')
  const literal = '<img src=x onerror=alert(1)> A suspicious message.'
  fireEvent.change(screen.getByRole('textbox'), { target: { value: `${literal} OTP: 123456` } })
  fireEvent.click(button('Continue'))
  fireEvent.click(button('Looks right'))
  choose('No')
  fireEvent.click(button('Next question'))
  choose('No')
  fireEvent.click(button('See next steps'))
  fireEvent.click(button('View summary'))
  expect(screen.getByText(`${literal} OTP [hidden]`)).toBeTruthy()
  expect(document.querySelector('img')).toBeNull()
})

it('uses speech to dictate, correct, confirm, answer both questions, and create a summary', () => {
  const replies = ['I sent 750 rupees after a strange call', 'change amount to five hundred', 'looks right',
    'yesterday', 'yes', 'no', 'make my summary']
  class MockRecognition {
    onstart!: () => void
    onend!: () => void
    onresult!: (event: { results: { transcript: string }[][] }) => void
    start() { this.onstart() }
    stop() {
      this.onresult({ results: [[{ transcript: replies.shift()! }]] })
      this.onend()
    }
  }
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('SpeechRecognition', MockRecognition)
  render(<App />)
  fireEvent.click(button('Tap to speak'))
  expect((button('Continue') as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(button('Stop listening'))
  const editor = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Review your words' })
  expect(editor.value).toContain('750 rupees')
  const say = (label: string) => { fireEvent.click(button(label)); fireEvent.click(button('Stop listening')) }
  say('Say a correction or confirm')
  expect(editor.value).toContain('₹500')
  say('Say a correction or confirm')
  say('Say your answer')
  expect(screen.getByText(/That reply didn’t match/)).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Was money sent or taken?' })).toBeTruthy()
  say('Say your answer')
  say('Say your answer')
  say('Ask for your summary')
  expect(screen.getByRole('heading', { name: 'Your incident summary' })).toBeTruthy()
  expect(screen.getByText('₹500')).toBeTruthy()
})
