import { el } from '../dom.js';
import { store } from '../store.js';

const TRANSLATIONS = [
  { value: 'en', label: 'Englisch' },
  { value: 'ar', label: 'Arabisch' },
  { value: 'both', label: 'Beide' },
];

const APPEARANCES = [
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
  { value: 'system', label: 'Automatisch' },
];

let storageNote = 'Dein Fortschritt wird in diesem Browser gespeichert.';

/** Other modules can explain here where the progress is saved. */
export function setStorageNote(text) {
  storageNote = text;
}

export function renderOptions() {
  return [
    el('h1', { class: 'title', tabindex: -1, text: 'Optionen' }),
    panel('Übersetzung', renderChoice('translation', TRANSLATIONS)),
    panel('Darstellung', renderChoice('appearance', APPEARANCES)),
    el('section', { class: 'panel' }, renderReadAloudSwitch()),
    panel('Fortschritt', el('p', { text: storageNote }), renderResetButtons()),
  ];
}

function panel(title, ...content) {
  return el('section', { class: 'panel' }, el('h2', { text: title }), content);
}

/** A row of buttons for a setting that has exactly one value. */
function renderChoice(setting, options) {
  const buttons = options.map(({ value, label }) =>
    el('button', { type: 'button', 'data-value': value }, label),
  );
  const update = () => {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.value === store.settings[setting]));
    }
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      store.changeSettings({ [setting]: button.dataset.value });
      update();
    });
  }
  update();
  return el('div', { class: 'choice', role: 'group' }, buttons);
}

function renderReadAloudSwitch() {
  const checkbox = el('input', {
    type: 'checkbox',
    role: 'switch',
    checked: store.settings.readAloud,
    onchange: (event) => store.changeSettings({ readAloud: event.target.checked }),
  });
  return el(
    'label',
    { class: 'switch' },
    el('span', { class: 'h2', text: 'Wörter automatisch vorlesen' }),
    checkbox,
  );
}

/** Deleting takes two clicks, because it cannot be undone. */
function renderResetButtons() {
  const buttons = el('div', { class: 'choice' });
  const button = (label, onclick, className) =>
    el('button', { type: 'button', class: className, onclick }, label);

  const ask = () => buttons.replaceChildren(button('Fortschritt löschen', confirm));
  const confirm = () =>
    buttons.replaceChildren(button('Ja, alles löschen', reset, 'warning'), button('Behalten', ask));
  const reset = () => {
    store.reset();
    buttons.replaceChildren(el('p', { role: 'status', text: 'Der Fortschritt ist gelöscht.' }));
  };

  ask();
  return buttons;
}
