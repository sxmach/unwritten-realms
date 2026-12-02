import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { start } from './ui/socket.ts';

// One web app, two screens: the address decides which one opens.
// /dm → DM console (laptop). Everything else → the player app (phones arrive
// via the QR code at /play?s=CODE). Each screen is loaded only when needed, so
// phones never download the DM console.
async function boot() {
  const isDm = window.location.pathname.startsWith('/dm');
  start(isDm ? 'dm' : 'player');
  const Screen = isDm ? (await import('./dm/DmApp.tsx')).DmApp : (await import('./player/PlayerApp.tsx')).PlayerApp;
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Screen />
    </StrictMode>,
  );
}

void boot();
