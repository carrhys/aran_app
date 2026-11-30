import { expect, it } from 'vitest'
import { matchSpoken, spokenAmount, suggestedAmount, updateStoryAmount } from './spoken'

it('matches complete triage answers in the chosen speech language', () => {
  expect(matchSpoken('हाँ।', 'hi-IN', ['yes', 'no', 'unsure'])).toBe('yes')
  expect(matchSpoken('தெரியவில்லை', 'ta-IN', ['yes', 'no', 'unsure'])).toBe('unsure')
  expect(matchSpoken('yesterday', 'en-IN', ['yes', 'no', 'unsure'])).toBeUndefined()
  expect(matchSpoken('no, wait, yes', 'en-IN', ['yes', 'no', 'unsure'])).toBeUndefined()
})

it('accepts correction phrases and common Indian number forms', () => {
  expect(spokenAmount('Change the amount to five hundred.')).toBe('500')
  expect(spokenAmount('Change amount to one lakh twenty thousand')).toBe('120000')
  expect(spokenAmount('रकम ५०० करो')).toBe('500')
  expect(spokenAmount('தொகை ௫௦௦ ஆக மாற்று')).toBe('500')
  expect(spokenAmount('keep the amount at 500')).toBeUndefined()
})

it('suggests a single unambiguous whole-rupee amount without rewriting decimal or multiple amounts', () => {
  expect(suggestedAmount('I paid seven hundred fifty rupees today.')).toBe('750')
  expect(suggestedAmount('I paid ₹500.')).toBe('500')
  expect(suggestedAmount('I paid 750.50 rupees.')).toBe('')
  expect(suggestedAmount('I paid ₹750.50.')).toBe('')
  expect(updateStoryAmount('I paid 750 rupees', '500')).toBe('I paid ₹500')
  expect(updateStoryAmount('They asked for ₹750, I paid ₹500', '600')).toBe('They asked for ₹750, I paid ₹500')
})
