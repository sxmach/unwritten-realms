// The DM console (laptop). Three columns: the table (session, party), the work
// (actions, rolls, combat) and the world (scene, map, story, log).

import { useState } from 'react';
import { DM_TOUR, EXTRAS } from '@ur/shared/content';
import { formatDate } from '@ur/shared/rules';
import type { DmView } from '@ur/shared/types';
import { DiceReveal } from '../ui/DiceReveal.tsx';
import { RulesIntro, Tour, useGuide } from '../ui/Guide.tsx';
import { Button, ConnectionDot, Panel, Toasts } from '../ui/kit.tsx';
import { LogList } from '../ui/LogList.tsx';
import { forgetToken, saveToken, send, useStore } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';
import { Title } from '../ui/Title.tsx';
import { CombatPanel } from './CombatPanel.tsx';
import { PartyPanel } from './PartyPanel.tsx';
import { SessionPanel } from './SessionPanel.tsx';
import { TablePanel } from './TablePanel.tsx';
import { CharterPanel, MapPanel, ScenePanel, StoryPanel } from './WorldPanel.tsx';

function Login() {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-8 p-6">
      <Title subtitle="DM console" />
      <form
        className="panel flex flex-col gap-3 p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const r = await send('dm:login', { password });
          setBusy(false);
          if (check(r) && r.ok && typeof r.data?.token === 'string') saveToken('dm', r.data.token);
        }}
      >
        <label className="flex flex-col gap-1">
          <span className="label">DM password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="current-password" />
        </label>
        <Button type="submit" disabled={!password || busy}>
          {busy ? 'Opening…' : 'Open the console'}
        </Button>
      </form>
    </main>
  );
}

function Header({ view, onRules, onTour }: { view: DmView; onRules: () => void; onTour: () => void }) {
  return (
    <header data-tour="header" className="bar-top sticky top-0 z-30 flex items-center justify-between gap-4 px-5 py-2">
      <div className="flex min-w-0 items-baseline gap-3">
        <span className="shrink-0 whitespace-nowrap font-serif text-xl text-gold" lang="hi">
          अनलिखे लोक
        </span>
        <span className="shrink-0 whitespace-nowrap font-serif">{view.campaignName}</span>
        {EXTRAS.calendar && <span className="min-w-0 truncate text-sm text-parchment-dim">{formatDate(view.gameMinutes)}</span>}
        {view.combat.active && <span className="shrink-0 whitespace-nowrap rounded bg-vermilion/30 px-2 text-sm">Combat · round {view.combat.round || 'setup'}</span>}
      </div>
      <div className="flex shrink-0 items-center gap-3 whitespace-nowrap">
        {view.pausedAt && (
          <Button small tone="danger" onClick={() => void send('pause:clear', {}).then((r) => check(r))}>
            ❚❚ A player paused the game · resume
          </Button>
        )}
        <Button small tone="ghost" onClick={onRules} title="Read the rules again">
          Rules
        </Button>
        <Button small tone="ghost" onClick={onTour} title="What does each section do?">
          Guide
        </Button>
        <ConnectionDot />
        <Button
          small
          tone="quiet"
          onClick={() => {
            forgetToken('dm');
            location.reload();
          }}
        >
          Sign out
        </Button>
      </div>
    </header>
  );
}

export function DmApp() {
  const { view: anyView, ready } = useStore();
  const view = anyView?.role === 'dm' ? anyView : null;
  const guide = useGuide('dm');

  if (!ready) return <p className="p-6 text-center text-parchment-dim">Connecting…</p>;
  if (!view) {
    return (
      <>
        <Toasts />
        <Login />
      </>
    );
  }

  return (
    <div className="min-h-dvh">
      <Toasts />
      <DiceReveal results={view.rollResults} />
      <Header view={view} onRules={guide.replayRules} onTour={guide.replayTour} />
      <main className="grid gap-6 p-4 lg:grid-cols-[20rem_minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-6">
          <SessionPanel view={view} />
          <PartyPanel view={view} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <CombatPanel view={view} />
          <TablePanel view={view} />
        </div>
        <div className="flex flex-col gap-6">
          <ScenePanel view={view} />
          <Panel tour="log" title="Log" fold="dm-log">
            <LogList log={view.log} showVisibility className="max-h-[28rem]" />
          </Panel>
          <MapPanel view={view} />
          <StoryPanel view={view} />
          <CharterPanel view={view} />
        </div>
      </main>
      {/* First visit: the rules cover the screen, then a tour of each section. */}
      {!guide.rulesDone && <RulesIntro role="dm" onDone={guide.finishRules} />}
      {guide.rulesDone && !guide.tourDone && <Tour steps={DM_TOUR} onDone={guide.finishTour} />}
    </div>
  );
}
