import { useEffect, useRef, useState } from 'react'
import type { SpeechLanguage } from './spoken'

interface Recognition {
  lang: string
  continuous: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  start(): void
  stop(): void
  abort(): void
}

const speechWindow = window as Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

function recognitionError(error: string) {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed': return 'Microphone access was blocked. Allow it in your browser or use the on-screen controls.'
    case 'no-speech': return 'We didn’t hear anything. Try speaking again or use the on-screen controls.'
    case 'audio-capture': return 'Your microphone isn’t available. Check your device or use the on-screen controls.'
    default: return 'Voice input is unavailable right now. Use the on-screen controls to continue.'
  }
}

export function useVoice(language: SpeechLanguage) {
  const recognition = useRef<Recognition | null>(null)
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)
  const [mode, setMode] = useState<'idle' | 'starting' | 'listening' | 'finishing'>('idle')
  const [voiceMessage, setVoiceMessage] = useState('')
  const [speaking, setSpeaking] = useState(false)

  function stopReading() {
    if (utterance.current) {
      utterance.current = null
      window.speechSynthesis.cancel()
    }
    setSpeaking(false)
  }

  function resetVoice() {
    const active = recognition.current
    recognition.current = null
    active?.abort()
    setMode('idle')
    setVoiceMessage('')
    stopReading()
  }

  useEffect(() => () => {
    const active = recognition.current
    recognition.current = null
    active?.abort()
    if (utterance.current) {
      utterance.current = null
      window.speechSynthesis.cancel()
    }
  }, [])

  function dictate(onText: (text: string) => void, continuous = false) {
    if (recognition.current) {
      if (mode === 'starting') resetVoice()
      if (mode === 'listening') {
        setMode('finishing')
        recognition.current.stop()
      }
      return
    }
    stopReading()
    const SpeechRecognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!SpeechRecognition || !window.isSecureContext) {
      setVoiceMessage('This browser can’t use the microphone here. You can continue with the on-screen controls.')
      return
    }

    const active = new SpeechRecognition()
    recognition.current = active
    active.lang = language
    active.continuous = continuous
    let transcript = ''
    let error = ''
    active.onstart = () => {
      if (recognition.current === active) setMode('listening')
    }
    active.onresult = ({ results }) => {
      if (recognition.current !== active) return
      transcript = Array.from(results, (result) => result[0].transcript).join(' ').trim()
    }
    active.onerror = (event) => {
      error = event.error
    }
    active.onend = () => {
      if (recognition.current !== active) return
      recognition.current = null
      setMode('idle')
      if (transcript) onText(transcript)
      else setVoiceMessage(recognitionError(error || 'no-speech'))
    }
    setVoiceMessage('')
    setMode('starting')
    try {
      active.start()
    } catch {
      recognition.current = null
      setMode('idle')
      setVoiceMessage(recognitionError('unavailable'))
    }
  }

  function read(text: string, spokenLanguage = language, toggle = true) {
    if (utterance.current) {
      stopReading()
      if (toggle) return
    }
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setVoiceMessage('Read aloud isn’t available in this browser.')
      return
    }
    setVoiceMessage('')
    const next = new SpeechSynthesisUtterance(text)
    next.lang = spokenLanguage
    next.rate = 0.9
    utterance.current = next
    const finish = () => {
      if (utterance.current !== next) return
      utterance.current = null
      setSpeaking(false)
    }
    next.onend = finish
    next.onerror = () => {
      if (utterance.current !== next) return
      finish()
      setVoiceMessage('Read aloud couldn’t start. You can read the steps on screen.')
    }
    setSpeaking(true)
    window.speechSynthesis.speak(next)
  }

  return { dictate, mode, read, resetVoice, speaking, voiceMessage }
}
