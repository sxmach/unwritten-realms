import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { start } from './ui/socket.ts';
import { hideSplash, showLanding, splashError } from './ui/splash.ts';

// One web app, three ways in: the address decides which one opens.
// /     → the landing page (the loading screen with "Join a table" / "Run the game").
// /dm   → DM console (laptop).
// other → the player app (phones arrive via the QR code at /play?s=CODE).
// Each screen is loaded only when needed, so phones never download the DM console.
async function boot() {
  const path = window.location.pathname;
  if (path === '/' || path === '') {
    await showLanding();
    return;
  }
  const isDm = path.startsWith('/dm');
  start(isDm ? 'dm' : 'player');
  const Screen = isDm ? (await import('./dm/DmApp.tsx')).DmApp : (await import('./player/PlayerApp.tsx')).PlayerApp;
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Screen />
    </StrictMode>,
  );
  await hideSplash();
}

boot().catch((err) => {
  console.error(err);
  splashError();
});
