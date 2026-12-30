/** Reads German text aloud with the voice of the browser. */

const LANGUAGE = 'de-DE';

const browserVoice = {
  isAvailable: () => 'speechSynthesis' in globalThis,

  speak(text) {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = LANGUAGE;
      utterance.rate = 0.9;
      const voice = speechSynthesis.getVoices().find(({ lang }) => lang.startsWith('de'));
      if (voice) utterance.voice = voice;
      utterance.onend = resolve;
      utterance.onerror = resolve;
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    });
  },
};

let voice = browserVoice;

/** Replaces the browser voice. A voice needs isAvailable() and speak(text). */
export function useVoice(newVoice) {
  voice = newVoice;
}

export const canSpeak = () => voice.isAvailable();

export async function speak(text) {
  if (canSpeak()) await voice.speak(text);
}
