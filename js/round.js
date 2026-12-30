import { AREAS, CARDS_PER_ROUND, TOPICS } from './config.js';
import { isDue } from './scheduler.js';

/** Cards that are due within the next minutes are asked right away. */
const LOOK_AHEAD = 15 * 60 * 1000;

/** One topic from each area, then the second one of each area, and so on. */
function mixTopics() {
  const byArea = AREAS.map((area) => TOPICS.filter((topic) => topic.area === area));
  const longest = Math.max(...byArea.map((topics) => topics.length));
  const rows = Array.from({ length: longest }, (_, row) => byArea.map((topics) => topics[row]));
  return rows
    .flat()
    .filter(Boolean)
    .map((topic) => topic.id);
}

const MIXED_TOPICS = mixTopics();

const byDueDate = (progress) => (a, b) => progress[a.id].due - progress[b.id].due;

/**
 * Picks words the learner has not seen yet. It always takes the next word from the topic with the
 * fewest started words, so a round mixes different areas. Words with the same spelling, such as the
 * two verbs "umfahren", never share a round.
 */
export function pickNewWords({ words, progress, levels, count, exclude = [] }) {
  const started = Object.fromEntries(MIXED_TOPICS.map((topic) => [topic, 0]));
  const queues = Object.fromEntries(MIXED_TOPICS.map((topic) => [topic, []]));
  for (const word of words) {
    if (progress[word.id]) started[word.topic] += 1;
    else if (levels.includes(word.level) && !exclude.includes(word)) queues[word.topic].push(word);
  }

  const picked = [];
  const spellings = new Set(exclude.map((word) => word.word));
  while (picked.length < count) {
    const available = MIXED_TOPICS.filter((topic) => queues[topic].length > 0);
    if (available.length === 0) break;

    const topic = available.reduce((a, b) => (started[b] < started[a] ? b : a));
    const word = queues[topic].shift();
    if (spellings.has(word.word)) continue;

    spellings.add(word.word);
    started[topic] += 1;
    picked.push(word);
  }
  return picked;
}

/** Due cards come first, new words fill the rest of the round. */
export function pickRound({ words, progress, levels, now = Date.now() }) {
  const due = words
    .filter((word) => isDue(progress[word.id], now + LOOK_AHEAD))
    .sort(byDueDate(progress))
    .slice(0, CARDS_PER_ROUND);
  const count = CARDS_PER_ROUND - due.length;
  return [...due, ...pickNewWords({ words, progress, levels, count, exclude: due })];
}

/** The next cards in the plan, even if they are not due yet. */
export function pickAhead({ words, progress }) {
  return words
    .filter((word) => progress[word.id])
    .sort(byDueDate(progress))
    .slice(0, CARDS_PER_ROUND);
}
