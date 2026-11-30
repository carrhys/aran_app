import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, ChevronRight, ClipboardList, Copy, Download, ExternalLink,
  LockKeyhole, Mic, Phone, Play, RotateCcw, ShieldCheck, Square, TriangleAlert, Volume2,
} from 'lucide-react'
import {
  answerLabels, DEMO_TRANSCRIPT, incidentSummary, MAX_LENGTH, redactDescription, summaryText, triage,
  type Answer,
} from './incident'
import { useVoice } from './voice'
import { matchSpoken, rupeeDigits, speech, spokenAmount, suggestedAmount, updateStoryAmount, type SpeechLanguage } from './spoken'

const stages = ['Tell us', 'Check details', 'Next steps', 'Summary']
const progressStage = [0, 1, 1, 1, 2, 3]
const answers = Object.keys(answerLabels) as Answer[]
const portal = 'https://cybercrime.gov.in/'

function Question({ name, legend, hint, value, onChange }: {
  name: string
  legend: string
  hint: string
  value: Answer | undefined
  onChange: (answer: Answer) => void
}) {
  return (
    <fieldset className="question" aria-describedby={`${name}-hint`}>
      <legend>{legend}</legend>
      <p id={`${name}-hint`}>{hint}</p>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {answers.map((answer) => (
          <label className="answer" key={answer}>
            <input type="radio" name={name} value={answer} checked={value === answer} onChange={() => onChange(answer)} required />
            {answerLabels[answer]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function UrgentHelp() {
  return (
    <aside className="sidebar grid gap-5" aria-label="Fraud help and privacy">
      <section id="urgent" tabIndex={-1} className="urgent-panel">
        <span className="urgent-icon"><TriangleAlert size={23} aria-hidden="true" /></span>
        <h2>Money lost to a scam?</h2>
        <p>Contact your bank or payment app now using its official number. In India, also call the cyber fraud helpline.</p>
        <a className="urgent-call" href="tel:1930"><Phone size={19} aria-hidden="true" /> Call 1930 <ArrowRight size={19} className="ml-auto" aria-hidden="true" /></a>
        <a className="portal-link" href={portal}>Open India’s reporting portal <ExternalLink size={15} aria-hidden="true" /></a>
      </section>
      <section className="privacy-panel flex items-start gap-3.5">
        <LockKeyhole size={21} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <h2>Your privacy</h2>
          <p>ARAN keeps your answers in this tab. Only share your summary with someone you trust.</p>
        </div>
      </section>
    </aside>
  )
}

function VoiceTurn({ label, hint, hintLanguage, mode, message, onSpeak, practice, disabled = false }: {
  label: string
  hint: string
  hintLanguage?: SpeechLanguage
  mode: ReturnType<typeof useVoice>['mode']
  message: string
  onSpeak: () => void
  disabled?: boolean
  practice?: { label: string; onClick: () => void }[]
}) {
  const busy = mode !== 'idle'
  const caption = { idle: label, starting: 'Cancel microphone', listening: 'Stop listening', finishing: 'Finishing…' }[mode]
  return (
    <div className="voice-turn">
      <div className="voice-area" data-listening={busy}>
        <button type="button" onClick={onSpeak} disabled={disabled || mode === 'finishing'} aria-describedby="voice-hint speech-privacy" className="mic-button">
          <span className="mic-icon">{busy ? <Square size={24} aria-hidden="true" /> : <Mic size={31} aria-hidden="true" />}</span>
          <span>{caption}</span>
        </button>
        <p id="voice-hint" lang={hintLanguage}>{hint}</p>
        <p className="sr-only" role="status">{busy ? caption : ''}</p>
      </div>
      <p role="status" className="status">{message}</p>
      {practice && <div className="practice-turn" role="group" aria-label="Try a sample voice reply">
        <p>Try a sample voice reply</p>
        <div className="flex flex-wrap gap-2">
          {practice.map((reply) => <button key={reply.label} type="button" className="secondary" disabled={disabled || busy} onClick={reply.onClick}><Play size={15} aria-hidden="true" /> {reply.label}</button>)}
        </div>
      </div>}
    </div>
  )
}

export function App() {
  const [stage, setStage] = useState(0)
  const [draft, setDraft] = useState('')
  const [replaceOnDictation, setReplaceOnDictation] = useState(false)
  const [amount, setAmount] = useState('')
  const [language, setLanguage] = useState<SpeechLanguage>('en-IN')
  const [voiceTarget, setVoiceTarget] = useState<'turn' | 'story' | 'amount'>('turn')
  const [money, setMoney] = useState<Answer>()
  const [access, setAccess] = useState<Answer>()
  const [demo, setDemo] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const editor = useRef<HTMLTextAreaElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const focusHeading = useRef(false)
  const voice = useVoice(language)
  const phrases = speech[language]
  const busy = voice.mode !== 'idle'
  const incident = money && access ? { description: draft, money, access, demo, amount } : undefined
  const result = incident && triage(incident)
  const summary = incident && incidentSummary(incident)

  useEffect(() => {
    if (focusHeading.current) {
      heading.current?.focus()
      focusHeading.current = false
    }
  }, [stage])

  function navigate(next: number) {
    voice.resetVoice()
    setNotice('')
    setError('')
    focusHeading.current = stage !== next
    setStage(next)
  }

  function review(text: string, fromVoice = false) {
    const clean = redactDescription(text)
    if (!clean || !/[\p{L}\p{N}]/u.test(clean)) {
      setError('Say or type a few words about what happened.')
      editor.current?.focus()
      return
    }
    setDraft(clean)
    setReplaceOnDictation(false)
    setAmount(suggestedAmount(clean))
    navigate(1)
    if (clean !== text.trim()) setNotice('We cleaned up the description and may have hidden sensitive details.')
    if (fromVoice) voice.read(phrases.reviewPrompt, language, false)
  }

  function reset() {
    setDraft('')
    setReplaceOnDictation(false)
    setAmount('')
    setMoney(undefined)
    setAccess(undefined)
    setDemo(false)
    navigate(0)
  }

  function useDemo() {
    setDemo(true)
    setMoney(undefined)
    setAccess(undefined)
    review(DEMO_TRANSCRIPT)
  }

  function voiceReply(text: string, fromVoice: boolean) {
    if (stage === 0) {
      review(replaceOnDictation ? text : [draft.trim(), text].filter(Boolean).join('\n'), fromVoice)
      return
    }
    if (stage === 1) {
      if (matchSpoken(text, language, ['confirm'])) {
        confirmDetails(fromVoice)
        return
      }
      if (matchSpoken(text, language, ['edit'])) {
        editStory()
        return
      }
      const correction = spokenAmount(text)
      if (correction !== undefined) {
        setAmount(correction)
        setDraft((previous) => updateStoryAmount(previous, correction))
        setNotice(`Amount changed to ₹${correction}. Check the details, then say “${phrases.confirm}.”`)
        if (fromVoice) voice.read(phrases.reviewPrompt, language, false)
        return
      }
    }
    if (stage === 2 || stage === 3) {
      const answer = matchSpoken(text, language, ['yes', 'no', 'unsure'])
      if (answer === 'yes' || answer === 'no' || answer === 'unsure') {
        advanceQuestion(answer, fromVoice)
        return
      }
    }
    if (stage === 4 && matchSpoken(text, language, ['summary'])) {
      navigate(5)
      if (fromVoice) voice.read(phrases.summaryPrompt, language, false)
      return
    }
    if (stage === 5) {
      const action = matchSpoken(text, language, ['read', 'edit'])
      if (action === 'read') { readSummary(); return }
      if (action === 'edit') { editStory(); return }
    }
    setNotice('That reply didn’t match. Try one of the phrases on screen or use the buttons.')
  }

  function capture() {
    setVoiceTarget('turn')
    setNotice('')
    setError('')
    voice.dictate((text) => voiceReply(text, true), stage === 0)
  }

  function changeTranscript(text: string) {
    setDraft(text)
    setAmount(suggestedAmount(text))
    setError('')
  }

  function captureField(field: 'story' | 'amount') {
    setVoiceTarget(field)
    setNotice('')
    setError('')
    voice.dictate((text) => {
      if (field === 'story') {
        changeTranscript(redactDescription(text))
        setNotice('Voice entry added. Please check your story.')
        return
      }
      const value = spokenAmount(text) ?? spokenAmount(`change amount to ${text}`)
      if (value === undefined) {
        setNotice('We couldn’t read that as an amount. Try again or type the amount.')
        return
      }
      setAmount(value)
      setDraft((previous) => updateStoryAmount(previous, value))
      setNotice(`Amount changed to ₹${value}. Check it before continuing.`)
    }, field === 'story')
  }

  function editStory() {
    setReplaceOnDictation(true)
    navigate(0)
    setNotice('Dictate the story again to replace it, or change only the words you want below.')
  }

  function confirmDetails(fromVoice = false) {
    if (!draft.trim()) {
      setError('Add a few words about what happened before continuing.')
      editor.current?.focus()
      return
    }
    const clean = redactDescription(draft)
    setDraft(amount ? updateStoryAmount(clean, amount) : clean)
    navigate(2)
    if (fromVoice) voice.read(phrases.moneyPrompt, language, false)
  }

  function advanceQuestion(answer: Answer, fromVoice = false) {
    if (stage === 2) {
      setMoney(answer)
      navigate(3)
      if (fromVoice && answer === 'yes') {
        voice.read(`${phrases.urgentPrompt} ${phrases.accessPrompt}`, language, false)
      } else if (fromVoice) voice.read(phrases.accessPrompt, language, false)
      return
    }
    if (!money) return
    setAccess(answer)
    navigate(4)
    if (fromVoice) {
      const plan = triage({ description: draft, money, access: answer, demo, amount })
      voice.read(language === 'en-IN' ? `${plan.title}. ${plan.steps.join(' ')} ${phrases.planPrompt}` : phrases.planPrompt, language, false)
    }
  }

  function practiceReplies(...replies: string[]) {
    return demo ? replies.map((label) => ({ label, onClick: () => voiceReply(label, false) })) : undefined
  }

  function readSummary() {
    if (!summary) return
    voice.read(`${summary.title}. ${summary.fields.map(([label, value]) => `${label}. ${value}.`).join(' ')} ${summary.steps.join(' ')}`, 'en-IN')
  }

  async function copySummary() {
    if (!summary) return
    try {
      await navigator.clipboard.writeText(summaryText(summary))
      setNotice('Summary copied.')
    } catch {
      setNotice('Copy is unavailable here. You can download the summary instead.')
    }
  }

  function downloadSummary() {
    if (!summary) return
    const url = URL.createObjectURL(new Blob([summaryText(summary)], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = demo ? 'aran-practice-summary.txt' : 'aran-incident-summary.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNotice('Summary download started.')
  }

  const questionName = stage === 2 ? 'money' : 'access'
  const questionAnswer = stage === 2 ? money : access
  const voiceFeedback = { mode: voiceTarget === 'turn' ? voice.mode : 'idle' as const, message: notice || voice.voiceMessage, onSpeak: capture, disabled: busy && voiceTarget !== 'turn' }
  const fieldButton = (field: 'story' | 'amount', label: string) => {
    const active = busy && voiceTarget === field
    return <button type="button" className="text-action" onClick={() => captureField(field)}
      disabled={busy && (!active || voice.mode === 'finishing')} aria-controls={field === 'story' ? 'review-description' : 'amount'}
      aria-describedby="speech-privacy" aria-pressed={active}>
      {active ? <Square size={17} aria-hidden="true" /> : <Mic size={17} aria-hidden="true" />}
      {active ? ({ starting: 'Cancel microphone', listening: 'Stop listening', finishing: 'Finishing…', idle: label })[voice.mode] : label}
    </button>
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="site-header">
        <div className="shell flex items-center justify-between gap-3">
          <div className="brand flex items-center gap-3">
            <span className="brand-mark"><ShieldCheck size={25} aria-hidden="true" /></span>
            <span><span className="brand-name">ARAN</span><span className="brand-detail">Cyber Safety Assistant</span></span>
          </div>
          <a href="#urgent" className="header-help"><Phone size={16} aria-hidden="true" /> Urgent help</a>
        </div>
      </header>

      <main className="shell main-shell" id="main">
        <div className="intro">
          <h1>Speak to get scam help.</h1>
          <p>Tell ARAN what happened. Get the next steps and a summary you can use when asking for help.</p>
        </div>
        <div className="layout grid items-start gap-6 lg:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)]">
          <section className="flow" aria-label="Incident assistance">
            <ol className="progress" aria-label="Your progress">
              {stages.map((label, index) => (
                <li key={label} aria-current={progressStage[stage] === index ? 'step' : undefined} data-complete={progressStage[stage] > index}>
                  <span className="step-number">{progressStage[stage] > index ? <Check size={15} aria-hidden="true" /> : index + 1}</span>
                  <span>{label}</span>
                </li>
              ))}
            </ol>

            <div className="flow-content">
              {demo && <div className="practice-banner"><span>Practice mode</span><button type="button" className="text-action" onClick={reset}>Exit demo</button></div>}
              <div className="speech-settings">
                <label htmlFor="speech-language">Speech language</label>
                <select id="speech-language" value={language} aria-describedby={language !== 'en-IN' ? 'speech-language-note' : undefined} onChange={(event) => { voice.resetVoice(); setNotice(''); setLanguage(event.target.value as SpeechLanguage) }}>
                  {Object.entries(speech).map(([locale, value]) => <option key={locale} value={locale} lang={locale}>{value.name}</option>)}
                </select>
              </div>
              {language !== 'en-IN' && <p className="field-hint" id="speech-language-note">Guidance and summary labels are in English. Your story stays in the language you spoke.</p>}
              <p id="speech-privacy" className="field-hint">Your browser may send audio to its speech provider. Leave out passwords, PINs, and one-time codes.</p>
              {stage === 0 && (
                <form onSubmit={(event) => { event.preventDefault(); if (!busy) review(draft) }} noValidate>
                  <h2 ref={heading} tabIndex={-1}>Tell us what happened</h2>
                  <VoiceTurn label={replaceOnDictation ? 'Say the story again' : 'Tap to speak'} hint="Speak in your own words. Tap again when you’re done." {...voiceFeedback} />
                  <div className="editor-label flex flex-wrap items-center justify-between gap-x-3">
                    <label htmlFor="description">Type what happened</label>
                    {!demo && !draft && <button type="button" className="text-action" onClick={useDemo} disabled={busy}><Play size={15} aria-hidden="true" /> Try a demo</button>}
                  </div>
                  <textarea id="description" ref={editor} value={draft} onChange={(event) => { setDraft(event.target.value); setError('') }}
                    maxLength={MAX_LENGTH} rows={3} placeholder="For example, I got a call from someone claiming to be my bank."
                    aria-describedby={error ? 'private-details description-error' : 'private-details'} aria-invalid={Boolean(error)} />
                  <p className="field-hint" id="private-details">Leave out account numbers and other private details.</p>
                  {error && <p id="description-error" className="error" role="alert">{error}</p>}
                  <div className="actions">
                    <button className="primary" disabled={busy}>Continue <ArrowRight size={19} aria-hidden="true" /></button>
                  </div>
                </form>
              )}

              {stage === 1 && (
                <form onSubmit={(event) => { event.preventDefault(); if (!busy) confirmDetails() }}>
                  <h2 ref={heading} tabIndex={-1}>Did we hear you right?</h2>
                  {demo && <p className="practice-task">Practice task. The actual payment was ₹500. Correct the ₹750 in the example.</p>}
                  <VoiceTurn label="Say a correction or confirm" hint={`“${phrases.correct}” · “${phrases.confirm}” · “${phrases.edit}”`} hintLanguage={language} {...voiceFeedback} practice={practiceReplies(phrases.correct, phrases.confirm)} />
                  <label className="editor-label flex items-center" htmlFor="review-description">Review your words</label>
                  <textarea id="review-description" ref={editor} value={draft} onChange={(event) => changeTranscript(event.target.value)} maxLength={MAX_LENGTH} rows={3} aria-invalid={Boolean(error)} />
                  {fieldButton('story', 'Dictate corrected story')}
                  <label className="editor-label flex items-center" htmlFor="amount">Amount mentioned (₹)</label>
                  <input id="amount" className="amount-input" inputMode="numeric" value={amount} onChange={(event) => setAmount(rupeeDigits(event.target.value).replace(/\D/gu, '').slice(0, 9))} />
                  {fieldButton('amount', 'Say amount')}
                  {error && <p className="error" role="alert">{error}</p>}
                  <div className="actions">
                    <button type="button" className="secondary" onClick={() => navigate(0)}><ArrowLeft size={18} aria-hidden="true" /> Add to story</button>
                    <button className="primary" disabled={busy}>Looks right <ArrowRight size={19} aria-hidden="true" /></button>
                  </div>
                </form>
              )}

              {(stage === 2 || stage === 3) && (
                <form onSubmit={(event) => { event.preventDefault(); if (!busy && questionAnswer) advanceQuestion(questionAnswer) }}>
                  <h2 ref={heading} tabIndex={-1}>{stage === 2 ? 'Was money sent or taken?' : 'Did you share details or give someone access?'}</h2>
                  {stage === 3 && money === 'yes' && <p className="urgent-reminder">Call your bank now. In India, you can also <a href="tel:1930">call 1930</a>.</p>}
                  <VoiceTurn label="Say your answer" hint={`“${phrases.yes}” · “${phrases.no}” · “${phrases.unsure}”`} hintLanguage={language} {...voiceFeedback} practice={practiceReplies(phrases.yes, phrases.no, phrases.unsure)} />
                  <button type="button" className="text-action" disabled={busy} onClick={() => voice.read(stage === 2 ? phrases.moneyPrompt : phrases.accessPrompt)}><Volume2 size={17} aria-hidden="true" /> {voice.speaking ? 'Stop reading' : 'Hear this question'}</button>
                  <Question key={questionName} name={questionName} legend="Or choose an answer" hint={stage === 2 ? 'Include payments you made because of the incident and any payments you don’t recognise.' : 'For example, a password, a one-time code, or access to your phone or computer.'} value={questionAnswer} onChange={stage === 2 ? setMoney : setAccess} />
                  <div className="actions">
                    <button type="button" className="secondary" onClick={() => navigate(stage - 1)}><ArrowLeft size={18} aria-hidden="true" /> Back</button>
                    <button className="primary" disabled={busy}>{stage === 2 ? 'Next question' : 'See next steps'} <ArrowRight size={19} aria-hidden="true" /></button>
                  </div>
                </form>
              )}

              {stage === 4 && result && (
                <>
                  <h2 ref={heading} tabIndex={-1}>{result.title}</h2>
                  <p className="section-intro">{demo ? 'Practice guidance for the demo story.' : 'Start with the first step below.'}</p>
                  <button type="button" className="secondary read-button" disabled={busy} onClick={() => voice.read(`${result.title}. ${result.steps.join(' ')}`, 'en-IN')}>
                    {voice.speaking ? <Square size={17} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />} {voice.speaking ? 'Stop reading' : 'Read steps aloud'}
                  </button>
                  <ol className="guidance-list">
                    {result.steps.map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span><p>{step}</p></li>)}
                  </ol>
                  {money === 'yes' && <a href="tel:1930" className="urgent-inline"><Phone size={17} aria-hidden="true" /> Call 1930 in India</a>}
                  <VoiceTurn label="Ask for your summary" hint={`“${phrases.summary}”`} hintLanguage={language} {...voiceFeedback} practice={practiceReplies(phrases.summary)} />
                  <div className="actions">
                    <button type="button" className="secondary" onClick={() => navigate(2)}><ArrowLeft size={18} aria-hidden="true" /> Change answers</button>
                    <button type="button" className="primary" onClick={() => navigate(5)}>View summary <ArrowRight size={19} aria-hidden="true" /></button>
                  </div>
                </>
              )}

              {stage === 5 && summary && (
                <>
                  <h2 ref={heading} tabIndex={-1}>{demo ? 'Practice incident summary' : 'Your incident summary'}</h2>
                  <p className="section-intro">Check the details before sharing. You can use this to explain what happened when you ask for help.</p>
                  <VoiceTurn label="Speak to review your summary" hint={`“${phrases.read}” · “${phrases.edit}”`} hintLanguage={language} {...voiceFeedback} practice={practiceReplies(phrases.read, phrases.edit)} />
                  <button type="button" className="text-action" disabled={busy} onClick={readSummary}><Volume2 size={17} aria-hidden="true" /> {voice.speaking ? 'Stop reading' : 'Read summary aloud'}</button>
                  <dl className="summary-fields">
                    {summary.fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                  </dl>
                  <h3 className="summary-subtitle">Suggested next steps</h3>
                  <ol className="guidance-list summary-steps">
                    {summary.steps.map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span><p>{step}</p></li>)}
                  </ol>
                  <div className="actions summary-actions">
                    <button type="button" className="secondary" onClick={copySummary}><Copy size={17} aria-hidden="true" /> Copy summary</button>
                    <button type="button" className="primary" onClick={downloadSummary}><Download size={18} aria-hidden="true" /> Download summary</button>
                  </div>
                  <div className="summary-links flex flex-wrap justify-between gap-x-4">
                    <button type="button" className="text-action" onClick={editStory}>Edit what happened <ChevronRight size={17} aria-hidden="true" /></button>
                    <button type="button" className="text-action" onClick={reset}><RotateCcw size={16} aria-hidden="true" /> Clear and start over</button>
                  </div>
                </>
              )}
            </div>
          </section>
          <UrgentHelp />
        </div>
        <footer className="site-footer flex items-start gap-2.5"><ClipboardList size={17} className="mt-0.5 shrink-0" aria-hidden="true" /> ARAN provides guidance. To file a report, use the official reporting portal.</footer>
      </main>
    </>
  )
}
