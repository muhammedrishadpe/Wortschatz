# Wortschatz B2–C2

Flashcards for German vocabulary from B2 to C2. Every word comes with an English translation, an
example sentence and, where it helps, synonyms. If you also want Arabic, turn it on under
"Optionen". The topics range from programming and logistics to politics, everyday life and
colloquial German. The interface is in German.

**Open the app: https://muhammedrishadpe.github.io/Wortschatz/**

<img src="docs/demo.webp" width="300" alt="Short film: picking an article, typing a missing word and turning an idiom card">

![Start page, an answered card, a sentence with a gap and the word list](docs/screenshots.png)

The project grew out of the word list I kept while learning German during my Ausbildung as a
Fachinformatiker. The original list is still in [vocabulary.md](vocabulary.md).

## 📱 Use Wortschatz Like an App

You can add Wortschatz to your smartphone's Home Screen for quick and easy access. No App Store or Play Store download required!

### 🍎 iPhone (iOS)

1. Open [Wortschatz](https://muhammedrishadpe.github.io/Wortschatz/) in **Safari**.
2. Tap the **Share** button.
3. Select **Add to Home Screen**.
4. Tap **Add**.

### 🤖 Android

1. Open [Wortschatz](https://muhammedrishadpe.github.io/Wortschatz/) in **Google Chrome**.
2. Tap the **three-dot menu (⋮)**.
3. Select **Add to Home screen**.
4. Tap **Add**.

✅ Wortschatz is now accessible directly from your Home Screen!

## How it works

A round has five cards. Each word goes through three stages:

1. You see the German word and say what it means. For nouns you also pick the article.
2. You see the translation and say the German word.
3. You type the missing word into a sentence.

After each card you choose how well you knew it. The first time, the card comes back after ten
minutes, one day, three days or seven days. After that, the gaps get longer every time you know the
word. The algorithm is a simplified version of SM-2.

Under "Spielen" there are three games of one minute each: picking the right article, matching
synonyms and finding the missing word in a sentence. Words you got wrong can be practised right
afterwards.

There is no account and no server. Your progress is saved in your browser, so clearing the browser
data also deletes it.

## Running it locally

The app is plain HTML, CSS and JavaScript without a build step. It uses JavaScript modules, which
browsers only load from a web server, so opening `index.html` directly does not work.

```sh
git clone https://github.com/muhammedrishadpe/Wortschatz.git
cd Wortschatz
npm start
```

The tests need Node.js 20 or newer:

```sh
npm test
```

## Adding a word

Each line in `data/words.json` is one card. Written out, it looks like this:

```json
{
  "id": "die-schleife",
  "topic": "programming",
  "level": "B2",
  "type": "noun",
  "article": "die",
  "word": "Schleife",
  "plural": "Schleifen",
  "en": "loop",
  "ar": "حلقة (تكرار)",
  "example": "Die *Schleife* läuft, bis die Liste leer ist.",
  "exampleEn": "The loop runs until the list is empty.",
  "icon": "reload"
}
```

The word between the asterisks is the one you have to type in the third stage. Verbs have `forms`
instead of `article` and `plural`, all other words have a `wordClass`. The `icon` and a list of
`synonyms` are optional. Topics are defined in `js/config.js`, icons in `data/icons.json`.

The recording is `data/audio/<id>.mp3`. Without one, the app uses the voice of the browser.

Run `npm test` afterwards. It reports missing fields, duplicates and unknown topics or icons.

## Project structure

```
index.html         page with the menu
css/style.css      layout and colours, light and dark
js/main.js         loads the data and starts the app
js/router.js       switches between the screens
js/scheduler.js    decides when a card comes back
js/round.js        picks the cards for a round
js/games.js        makes the questions for the games
js/store.js        progress and settings
js/views/          one file per screen
data/              words, icons and recordings
tests/             tests for the logic and the word data
```

## Accuracy

Articles, plurals, verb forms and translations were checked against dictionaries. The Arabic has not
been reviewed by a native speaker yet. There is no official word list above B1, so the levels are
estimates. If you find a mistake, please open an issue.

## Credits

Synonyms checked with [OpenThesaurus](https://www.openthesaurus.de).
Voice: [Thorsten](https://github.com/thorstenMueller/Thorsten-Voice), CC0.
Icons: [Tabler Icons](https://tabler.io/icons), MIT licence.
Font: [Rubik](https://github.com/googlefonts/rubik), SIL Open Font License.
