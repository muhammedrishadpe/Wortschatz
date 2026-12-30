/** Small helpers to build the page without a framework. */

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

let icons = {};

export function setIcons(paths) {
  icons = paths;
}

function build(node, props, children) {
  for (const [name, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (name === 'text') node.textContent = value;
    else if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? '' : value);
  }
  const visible = children
    .flat(Infinity)
    .filter((child) => child !== null && child !== undefined && child !== false);
  node.append(...visible);
  return node;
}

/** el('button', { class: 'primary', onclick: start }, 'Los') */
export function el(tag, props, ...children) {
  return build(document.createElement(tag), props, children);
}

export function svg(tag, props, ...children) {
  return build(document.createElementNS(SVG_NAMESPACE, tag), props, children);
}

export function icon(name, className) {
  return svg(
    'svg',
    { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: className },
    svg('path', { d: icons[name] ?? '' }),
  );
}

/** Every article has its own shape, so the hint does not depend on colour alone. */
const SHAPES = {
  der: { path: 'M12 12H52V52H12Z', eyes: 32 },
  die: { path: 'M32 10A22 22 0 1 0 32.1 10Z', eyes: 32 },
  das: { path: 'M32 12L55 52H9Z', eyes: 40 },
  verb: { path: 'M32 8L41 23L56 32L41 41L32 56L23 41L8 32L23 23Z', eyes: 33 },
  other: { path: 'M10 54V32A22 22 0 0 1 54 32V54Z', eyes: 36 },
};

/** Draws the shape of an article or word type. Colours come from the CSS class. */
export function shape(kind, className = '') {
  const { path, eyes } = SHAPES[kind];
  return svg(
    'svg',
    { viewBox: '0 0 64 64', 'aria-hidden': 'true', class: `shape ${className}` },
    svg('path', { d: path }),
    svg('circle', { cx: 25, cy: eyes, r: 4 }),
    svg('circle', { cx: 39, cy: eyes, r: 4 }),
  );
}
