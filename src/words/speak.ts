const LANGUAGE = 'en-US'
// A little slower than normal speech, for someone meeting the word for the first time.
const RATE = 0.85

// Kept while it is being read: some browsers stop when the object is cleaned up.
let current: SpeechSynthesisUtterance | null = null

export function canSpeak(): boolean {
  return Boolean(window.speechSynthesis) && typeof window.SpeechSynthesisUtterance === 'function'
}

/** Reads an English word aloud. Whatever is still being read is cut off first. */
export function speak(text: string): void {
  if (!canSpeak()) return
  try {
    const synth = window.speechSynthesis
    if (synth.speaking || synth.pending) synth.cancel()
    current = new SpeechSynthesisUtterance(text)
    current.lang = LANGUAGE
    current.rate = RATE
    synth.speak(current)
  } catch {
    // The word is also on screen: silence is no loss.
  }
}
