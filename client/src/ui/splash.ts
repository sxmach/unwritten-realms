// Drives the loading screen written into index.html (#splash).
// On "/" it ends as the landing page (two choices). On /dm and /play it fades out
// once the screen has loaded. The full show (art + title) runs once per browser
// session; after that a reload or reconnect only shows it for as long as loading
// actually takes, so phones that drop and come back are not held up.

const SEEN_KEY = 'ur.splash.seen';
const FIRST_SHOW_MS = 1800;
const FONT_WAIT_MS = 2000;

const el = () => document.getElementById('splash');

function setStatus(text: string) {
  const s = document.getElementById('splash-status');
  if (s) s.textContent = text;
}

async function settle() {
  const firstTime = !sessionStorage.getItem(SEEN_KEY);
  sessionStorage.setItem(SEEN_KEY, '1');
  const fonts = document.fonts?.ready ?? Promise.resolve();
  await Promise.race([fonts, new Promise((r) => setTimeout(r, FONT_WAIT_MS))]);
  const wait = (firstTime ? FIRST_SHOW_MS : 0) - performance.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}

/** "/" — keep the screen up and offer the two ways in. */
export async function showLanding() {
  await settle();
  el()?.setAttribute('data-state', 'landing');
}

/** /dm or /play — the screen is rendered; lift the curtain. */
export async function hideSplash() {
  setStatus('The lamps are lit.');
  await settle();
  const s = el();
  if (!s) return;
  s.setAttribute('data-state', 'ready');
  await new Promise((r) => setTimeout(r, 250));
  s.setAttribute('data-state', 'done');
  setTimeout(() => s.remove(), 700);
}

/** Something went wrong loading the screen: say so instead of loading forever. */
export function splashError() {
  setStatus('Could not load the game. Check the connection and reload the page.');
}
