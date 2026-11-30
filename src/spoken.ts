export type SpeechLanguage = 'en-IN' | 'hi-IN' | 'ta-IN'
export type SpeechAction = 'confirm' | 'summary' | 'read' | 'edit' | 'yes' | 'no' | 'unsure'

export const speech = {
  'en-IN': {
    name: 'English', confirm: 'Looks right', summary: 'Make my summary', read: 'Read my summary', edit: 'Edit my story',
    yes: 'Yes', no: 'No', unsure: 'Not sure', correct: 'Change amount to 500',
    storyPrompt: 'Tell me what happened.', reviewPrompt: 'Say looks right, or say change amount to, followed by the correct amount.',
    moneyPrompt: 'Was money sent or taken? Say yes, no, or not sure.', accessPrompt: 'Did you share a code or password, or give someone access? Say yes, no, or not sure.',
    planPrompt: 'Say make my summary when you are ready.', summaryPrompt: 'Say read my summary to hear it aloud, or edit my story to make a change.',
    urgentPrompt: 'Call your bank now. In India, also call 1930.',
  },
  'hi-IN': {
    name: 'हिन्दी', confirm: 'सही है', summary: 'सारांश बनाओ', read: 'सारांश पढ़ो', edit: 'कहानी बदलो',
    yes: 'हाँ', no: 'नहीं', unsure: 'पता नहीं', correct: 'रकम 500 करो',
    storyPrompt: 'बताइए क्या हुआ।', reviewPrompt: 'अगर विवरण सही है तो कहें सही है। रकम बदलने के लिए कहें रकम, सही रकम, और करो।',
    moneyPrompt: 'क्या पैसे भेजे गए या खाते से कटे? हाँ, नहीं या पता नहीं कहें।', accessPrompt: 'क्या आपने कोड या पासवर्ड बताया या किसी को फ़ोन या खाते का इस्तेमाल करने दिया? हाँ, नहीं या पता नहीं कहें।',
    planPrompt: 'जब तैयार हों, कहें सारांश बनाओ।', summaryPrompt: 'सुनने के लिए कहें सारांश पढ़ो। बदलाव के लिए कहें कहानी बदलो।',
    urgentPrompt: 'अपने बैंक को अभी कॉल करें। भारत में 1930 पर भी कॉल करें।',
  },
  'ta-IN': {
    name: 'தமிழ்', confirm: 'சரியாக உள்ளது', summary: 'சுருக்கம் உருவாக்கு', read: 'சுருக்கத்தை படி', edit: 'விவரத்தை மாற்று',
    yes: 'ஆம்', no: 'இல்லை', unsure: 'தெரியவில்லை', correct: 'தொகை 500 ஆக மாற்று',
    storyPrompt: 'என்ன நடந்தது என்று சொல்லுங்கள்.', reviewPrompt: 'விவரம் சரியாக இருந்தால் சரியாக உள்ளது என்று சொல்லுங்கள். தொகையை மாற்ற, தொகையையும் சரியான எண்ணையும் சொல்லுங்கள்.',
    moneyPrompt: 'பணம் அனுப்பப்பட்டதா அல்லது எடுக்கப்பட்டதா? ஆம், இல்லை அல்லது தெரியவில்லை என்று சொல்லுங்கள்.', accessPrompt: 'ரகசிய குறியீடு அல்லது கடவுச்சொல்லை சொன்னீர்களா, அல்லது யாரையாவது உங்கள் சாதனத்தை பயன்படுத்த அனுமதித்தீர்களா? ஆம், இல்லை அல்லது தெரியவில்லை என்று சொல்லுங்கள்.',
    planPrompt: 'தயார் என்றால் சுருக்கம் உருவாக்கு என்று சொல்லுங்கள்.', summaryPrompt: 'கேட்க சுருக்கத்தை படி என்றும், திருத்த விவரத்தை மாற்று என்றும் சொல்லுங்கள்.',
    urgentPrompt: 'உங்கள் வங்கியை உடனே அழையுங்கள். இந்தியாவில் 1930 எண்ணையும் அழையுங்கள்.',
  },
} satisfies Record<SpeechLanguage, Record<string, string>>

const aliases: Record<SpeechAction, string[]> = {
  confirm: ['correct', 'that is right', 'that’s right', "that's right", 'ठीक है', 'சரி'],
  summary: ['make summary', 'create summary', 'show summary', 'show my summary'],
  read: ['read summary', 'read it', 'read aloud', 'सारांश पढ़ो', 'சுருக்கத்தைப் படி'],
  edit: ['edit story', 'change my story', 'start editing'],
  yes: ['yeah', 'yep', 'yes i did', 'हां', 'ஆமாம்'],
  no: ['nope', 'no i did not', "no i didn't", 'नही'],
  unsure: ["i'm not sure", 'i am not sure', 'i don’t know', "i don't know", 'मुझे पता नहीं'],
}

function normalize(text: string) {
  return text.normalize('NFC').trim().toLowerCase().replace(/[,.!?।…]+$/u, '').trim().replace(/\s+/gu, ' ')
}

export function matchSpoken(text: string, language: SpeechLanguage, allowed: SpeechAction[]) {
  const phrase = normalize(text)
  return allowed.find((action) => [speech[language][action], speech['en-IN'][action], ...aliases[action]].map(normalize).includes(phrase))
}

export function rupeeDigits(text: string) {
  return text.replace(/[०-९௦-௯]/gu, (digit) => String('०१२३४५६७८९௦௧௨௩௪௫௬௭௮௯'.indexOf(digit) % 10))
}

const numbers = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const tens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const scales: Record<string, number> = { thousand: 1000, lakh: 100000, lakhs: 100000, million: 1000000, crore: 10000000, crores: 10000000 }
const localAmounts: Record<string, string> = { 'पाँच सौ': '500', 'पांच सौ': '500', 'सात सौ पचास': '750', 'एक हजार': '1000', 'ஐநூறு': '500', 'எழுநூற்று ஐம்பது': '750', 'ஆயிரம்': '1000' }

function wholeRupees(value: string) {
  const phrase = normalize(rupeeDigits(value)).replace(/^(?:₹|rs\.?|inr)\s*/iu, '').replace(/\s*(?:rupees?|रुपये|रुपए|ரூபாய்)$/iu, '')
  if (/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)$/u.test(phrase)) {
    const digits = phrase.replace(/,/g, '')
    return digits.length <= 9 ? String(Number(digits)) : undefined
  }
  if (Object.hasOwn(localAmounts, phrase)) return localAmounts[phrase]
  let total = 0
  let group = 0
  let previousScale = Infinity
  const words = phrase.split(/[ -]/u).filter((word) => word !== 'and')
  if (!words.length) return undefined
  for (const word of words) {
    const unit = numbers.indexOf(word)
    const ten = tens.indexOf(word)
    if (unit >= 0) group += unit
    else if (ten >= 0) group += (ten + 2) * 10
    else if (word === 'hundred' && group > 0 && group < 10) group *= 100
    else if (Object.hasOwn(scales, word) && group > 0 && scales[word] < previousScale) {
      previousScale = scales[word]
      total += group * previousScale
      group = 0
    } else return undefined
  }
  return total + group <= 999999999 ? String(total + group) : undefined
}

export function spokenAmount(text: string) {
  const phrase = normalize(text)
  const match = /^(?:please )?(?:change|correct|set)(?: the)? amount to\s+(.+)$/u.exec(phrase)
    ?? /^रकम\s+(.+?)\s+करो$/u.exec(phrase)
    ?? /^தொகை\s+(.+?)(?:\s+ஆக)?\s+மாற்று$/u.exec(phrase)
  return match ? wholeRupees(match[1]) : undefined
}

const digits = '[0-9०-९௦-௯]'
const amountWords = [...numbers, ...tens, ...Object.keys(scales), 'hundred', 'and'].join('|')
const amountInStory = new RegExp(
  `(?:₹|\\b(?:rs\\.?|inr)\\s*)\\s*${digits}(?:[0-9०-९௦-௯,]*${digits})?(?!${digits}|[.,]${digits})` +
  `|(?<![0-9०-९௦-௯.,])${digits}(?:[0-9०-९௦-௯,]*${digits})?\\s*(?:rupees?\\b|रुपये|रुपए|ரூபாய்)` +
  `|\\b(?:(?:${amountWords})[ -]+){1,12}rupees?\\b`, 'giu',
)

export function suggestedAmount(text: string) {
  const matches = Array.from(text.matchAll(amountInStory))
  return matches.length === 1 ? wholeRupees(matches[0][0]) ?? '' : ''
}

export function updateStoryAmount(text: string, amount: string) {
  return suggestedAmount(text) ? text.replace(amountInStory, `₹${amount}`) : text
}
