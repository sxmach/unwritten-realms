import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { DmApp } from './dm/DmApp.tsx';
import { PlayerApp } from './player/PlayerApp.tsx';
import { Home } from './ui/Home.tsx';

// One web app, two screens: the address decides which one opens.
// /dm → DM console (laptop), /play → player app (phone). Anything else → a small menu.
function pickScreen(pathname: string) {
  if (pathname.startsWith('/dm')) return <DmApp />;
  if (pathname.startsWith('/play')) return <PlayerApp />;
  return <Home />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>{pickScreen(window.location.pathname)}</StrictMode>,
);
