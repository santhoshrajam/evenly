/**
 * The launch screen lives in index.html (#boot), so it shows before any code loads.
 * hideSplash() lets the logo finish one spin, then fades it out. playSplash() shows it again after login, with a greeting.
 */
const MIN_MS = 2000; // long enough to read the short line under the logo
let timer;

function fadeAfter(ms) {
  const el = document.getElementById('boot');
  if (!el) return;
  clearTimeout(timer);
  el.style.pointerEvents = 'none'; // never blocks a tap once the app is ready
  timer = setTimeout(() => {
    el.classList.add('out');
    timer = setTimeout(() => { el.hidden = true; }, 260);
  }, ms);
}

export function hideSplash() {
  fadeAfter(Math.max(0, MIN_MS - performance.now()));
}

export function playSplash(message) {
  const el = document.getElementById('boot');
  if (!el) return;
  const label = el.querySelector('b');
  if (label && message) label.textContent = message;
  const line = el.querySelector('p');
  if (line && window.evenlyQuote) line.textContent = window.evenlyQuote();
  el.hidden = true;
  el.classList.remove('out');
  void el.offsetWidth; // restart the animation
  el.hidden = false;
  fadeAfter(MIN_MS);
}
