/** Reads German words aloud. Every word has a recording, the voice of the browser is the backup. */

import { fullWord } from './deck.js';

/** One player for all words, because iPhones allow sound per player and not per page. */
let player;

const recordings = {
  isAvailable: () => true,

  speak(word) {
    player ??= new Audio();
    player.pause();
    player.src = `data/audio/${word.id}.mp3`;
    return new Promise((resolve) => {
      player.onended = resolve;
      player.onpause = resolve;
      player.onerror = () => resolve(speakWithBrowser(fullWord(word)));
      player.play().catch(resolve);
    });
  },
};

function speakWithBrowser(text) {
  if (!('speechSynthesis' in globalThis)) return undefined;
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'de-DE';
    utterance.onend = resolve;
    utterance.onerror = resolve;
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  });
}

let voice = recordings;

/** Replaces the recordings. A voice needs isAvailable() and speak(word). */
export function useVoice(newVoice) {
  voice = newVoice;
}

export const canSpeak = () => voice.isAvailable();

export async function speak(word) {
  if (canSpeak()) await voice.speak(word);
}
