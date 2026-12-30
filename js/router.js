/** Shows one view at a time. The view name is the part after # in the address. */

const START = 'start';

const views = new Map();
const listeners = [];
let currentKeyHandler = null;

/** `render` returns the elements of the view. `isOpen` can block a view, for example without a round. */
export function addView(name, render, isOpen = () => true) {
  views.set(name, { render, isOpen });
}

/** Called with the name of the view after every change. */
export function onViewChange(listener) {
  listeners.push(listener);
}

/** Key presses go to this function until the next view is shown. */
export function handleKeysWith(handler) {
  currentKeyHandler = handler;
}

export function currentView() {
  const name = location.hash.slice(1);
  return views.get(name)?.isOpen() ? name : START;
}

export function showCurrentView({ keepScroll = false } = {}) {
  const name = currentView();
  currentKeyHandler = null;
  const main = document.querySelector('main');
  main.className = `view-${name}`;
  main.replaceChildren(...[views.get(name).render()].flat());
  listeners.forEach((listener) => listener(name));
  if (!keepScroll) window.scrollTo(0, 0);
}

export function navigate(name) {
  if (location.hash === `#${name}`) showCurrentView();
  else location.hash = name;
}

export function startRouter() {
  window.addEventListener('hashchange', () => showCurrentView());
  window.addEventListener('keydown', (event) => currentKeyHandler?.(event));
  showCurrentView();
}
