import { canSpeak, speak } from '../../src/words/speak'

afterEach(() => vi.unstubAllGlobals())

function stubSpeech(state: { speaking: boolean }) {
  const calls: unknown[] = []
  class Utterance {
    lang = ''
    rate = 1
    constructor(public text: string) {}
  }
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
  vi.stubGlobal('speechSynthesis', {
    ...state,
    pending: false,
    cancel: () => calls.push('cancel'),
    speak: (u: Utterance) => calls.push({ text: u.text, lang: u.lang }),
  })
  return calls
}

test('speak không ném lỗi khi trình duyệt không có speechSynthesis', () => {
  vi.stubGlobal('speechSynthesis', undefined)
  expect(canSpeak()).toBe(false)
  expect(() => speak('vase')).not.toThrow()
})

test('đọc bằng giọng en-US', () => {
  const calls = stubSpeech({ speaking: false })
  expect(canSpeak()).toBe(true)
  speak('vase')
  expect(calls).toEqual([{ text: 'vase', lang: 'en-US' }])
})

test('hủy lần đọc đang dở trước khi đọc từ mới', () => {
  const calls = stubSpeech({ speaking: true })
  speak('neck')
  expect(calls).toEqual(['cancel', { text: 'neck', lang: 'en-US' }])
})
