// Session: open it, show the QR code and code, see who's here, add bots, kick, lock.

import { useState } from 'react';
import { CLASSES } from '@ur/shared/content';
import type { DmView } from '@ur/shared/types';
import { Button, Panel } from '../ui/kit.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

export function SessionPanel({ view }: { view: DmView }) {
  const [bigQr, setBigQr] = useState(false);
  const [newCampaign, setNewCampaign] = useState('');
  const s = view.session;
  const players = view.players.filter((p) => !p.kicked);
  const charOf = (id: string | null) => view.characters.find((c) => c.id === id);

  return (
    <Panel tour="session" fold="dm-session" title={`Session ${s.number || ''}`} right={<span className={`text-xs ${s.open ? 'text-jade' : 'text-parchment-faint'}`}>{s.open ? (s.locked ? 'Open · locked' : 'Open') : 'Closed'}</span>}>
      {s.open ? (
        <div className="flex flex-col items-center gap-2">
          {view.qrDataUrl ? (
            <button type="button" onClick={() => setBigQr(true)} title="Show large" className="rounded bg-parchment p-1">
              <img src={view.qrDataUrl} alt={`QR code to join: ${view.joinUrl}`} className="h-40 w-40" />
            </button>
          ) : (
            <div className="flex h-40 w-40 items-center justify-center text-sm text-parchment-dim">Making QR…</div>
          )}
          <p className="font-sans text-3xl font-bold tracking-[0.25em] text-gold">{s.code}</p>
          <p className="break-all text-center text-xs text-parchment-faint">{view.joinUrl}</p>
          {view.joinUrl.includes('localhost') && <p className="text-center text-xs text-vermilion-text">Phones can't open localhost. Start with npm run play for a public link.</p>}
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            <Button small tone="ghost" onClick={() => void send('session:lock', { locked: !s.locked }).then((r) => check(r))}>
              {s.locked ? 'Unlock joins' : 'Lock joins'}
            </Button>
            <Button
              small
              tone="ghost"
              onClick={() => {
                if (confirm('End this session? Players stay in the campaign.')) void send('session:close', {}).then((r) => check(r));
              }}
            >
              End session
            </Button>
          </div>
        </div>
      ) : (
        <Button className="w-full" onClick={() => void send('session:open', {}).then((r) => check(r))}>
          Open session {s.number + 1}
        </Button>
      )}

      <div className="rule my-4" />
      <div className="mb-2 flex items-center justify-between">
        <h3 className="label">At the table ({players.length})</h3>
        <Button small tone="ghost" onClick={() => void send('bot:add', {}).then((r) => check(r, 'Bot added.'))}>
          + Bot player
        </Button>
      </div>
      <ul className="flex flex-col gap-1.5 text-sm">
        {players.map((p) => {
          const c = charOf(p.characterId);
          return (
            <li key={p.id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate">
                <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${p.connected ? 'bg-jade' : 'bg-parchment-faint/50'}`} />
                {p.name}
                {c && (
                  <span className="text-parchment-faint">
                    {' '}
                    · {c.name}, {CLASSES[c.classKey]?.name}
                  </span>
                )}
                {!c && <span className="text-parchment-faint"> · making a character</span>}
              </span>
              <Button
                small
                tone="quiet"
                onClick={() => {
                  if (confirm(`Remove ${p.name} from the table? Their character leaves the party too.`)) {
                    void send(p.isBot ? 'bot:remove' : 'player:kick', { playerId: p.id }).then((r) => check(r));
                  }
                }}
              >
                {p.isBot ? 'Remove' : 'Kick'}
              </Button>
            </li>
          );
        })}
        {players.length === 0 && <li className="text-parchment-dim">Nobody yet. Show the QR code, or add a bot.</li>}
      </ul>

      <div className="rule my-4" />
      {/* Starting over makes a fresh game. The old one is kept under "Saved games". */}
      <Button
        tone="ghost"
        className="w-full"
        onClick={() => {
          const name = prompt(
            'Start a new game. What should it be called?\n\nEveryone starts again with new characters. This game is kept under "Saved games", so you can go back to it.',
            `Game ${view.campaigns.length + 1}`,
          );
          if (name?.trim()) void send('campaign:create', { name: name.trim().slice(0, 60) }).then((r) => check(r, 'New game started. Open a session so players can join.'));
        }}
      >
        Start a new game
      </Button>

      <details className="mt-3 text-sm">
        <summary className="label cursor-pointer">Saved games</summary>
        <ul className="mt-2 flex flex-col gap-1">
          {view.campaigns.map((c) => (
            <li key={c.id} className="flex items-center justify-between">
              <span className={c.id === view.campaignId ? 'text-gold' : ''}>{c.name}</span>
              {c.id !== view.campaignId && (
                <Button
                  small
                  tone="quiet"
                  onClick={() => {
                    if (confirm(`Go back to ${c.name}? Players will need to rejoin.`)) void send('campaign:open', { campaignId: c.id }).then((r) => check(r));
                  }}
                >
                  Open
                </Button>
              )}
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (check(await send('campaign:create', { name: newCampaign.trim() }), 'New game started.')) setNewCampaign('');
          }}
        >
          <input value={newCampaign} onChange={(e) => setNewCampaign(e.target.value)} placeholder="New game name" className="flex-1 py-1" />
          <Button small type="submit" disabled={!newCampaign.trim()}>
            Create
          </Button>
        </form>
      </details>

      {bigQr && view.qrDataUrl && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/95" onClick={() => setBigQr(false)}>
          <img src={view.qrDataUrl} alt="Join QR code" className="h-[min(70vh,70vw)] w-[min(70vh,70vw)] rounded bg-parchment p-2" />
          <p className="font-sans text-5xl font-bold tracking-[0.3em] text-gold">{s.code}</p>
          <p className="text-parchment-dim">Scan to join · click to close</p>
        </div>
      )}
    </Panel>
  );
}
