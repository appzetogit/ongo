import { useState } from "react"

export function useVoiceSearch(onResult) {
  const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null
  const [listening, setListening] = useState(false)
  const start = () => {
    if (!Recognition || listening) return
    const rec = new Recognition()
    rec.lang = "en-IN"
    rec.interimResults = false
    rec.onresult = (e) => onResult(e.results?.[0]?.[0]?.transcript || "")
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    setListening(true)
    rec.start()
  }
  return { supported: Boolean(Recognition), listening, start }
}
