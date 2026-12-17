/**
 * Laptop and big-screen fit: the whole app is drawn for a 1440 x 760 window and grows with the screen,
 * so a 1920 or 4K monitor shows the same comfortable layout instead of a small card in an empty page.
 * Phones and tablets are not touched.
 */
export const fitFor = (w, h) => {
  if (w < 1024) return 1;
  const z = Math.min(w / 1440, h / 760, 3);
  return z <= 1 ? 1 : Math.round(z * 100) / 100;
};

let current = 1;
/** How much the app is enlarged right now. Positions read from the screen must be divided by this. */
export const fit = () => current;

export function startFit() {
  const set = () => {
    current = fitFor(window.innerWidth, window.innerHeight);
    document.documentElement.style.setProperty('--fit', current);
    // Short window: the repeated lines on the sign-up page are dropped so it fits without scrolling
    document.documentElement.classList.toggle('short', window.innerWidth >= 1024 && window.innerHeight / current < 860);
    document.documentElement.classList.toggle('very-short', window.innerWidth >= 1024 && window.innerHeight / current < 720);
  };
  set();
  window.addEventListener('resize', set);
}
