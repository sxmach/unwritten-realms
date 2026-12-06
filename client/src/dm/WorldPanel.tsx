// Scene, narration, time, map, quests, favours and the table charter.

import { useEffect, useState } from 'react';
import { formatDate } from '@ur/shared/rules';
import { EXTRAS } from '@ur/shared/content';
import type { DmView } from '@ur/shared/types';
import { Button, Panel } from '../ui/kit.tsx';
import { MapView } from '../ui/MapView.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

export function ScenePanel({ view }: { view: DmView }) {
  const [title, setTitle] = useState(view.scene.title);
  const [narration, setNarration] = useState(view.scene.narration);
  const [dmNotes, setDmNotes] = useState(view.scene.dmNotes ?? '');
  const [say, setSay] = useState('');
  const [to, setTo] = useState<string[]>([]);
  const players = view.players.filter((p) => !p.kicked && p.characterId);

  // Follow changes made elsewhere (another DM tab, a campaign switch).
  useEffect(() => {
    setTitle(view.scene.title);
    setNarration(view.scene.narration);
    setDmNotes(view.scene.dmNotes ?? '');
  }, [view.scene.title, view.scene.narration, view.scene.dmNotes]);

  return (
    <Panel tour="scene" title="Scene" right={EXTRAS.calendar && <span className="text-xs text-parchment-dim">{formatDate(view.gameMinutes)}</span>}>
      <div className="flex flex-col gap-2">
        {/* Labels above each box (not only placeholders) so it's clear, even once
            filled in, which text the players see and which only the DM sees. */}
        <label className="flex flex-col gap-1">
          <span className="label">Title (players see it)</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="The Drowned Stepwell" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">Scene (shown on every phone)</span>
          <textarea value={narration} onChange={(e) => setNarration(e.target.value)} rows={3} placeholder="What the players see and hear" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="label text-indigo">Your notes (only you)</span>
          <textarea value={dmNotes} onChange={(e) => setDmNotes(e.target.value)} rows={2} placeholder="Secrets, what's really going on" className="border-indigo/50" />
        </label>
        <Button small onClick={() => void send('scene:update', { title: title.trim(), narration: narration.trim(), dmNotes: dmNotes.trim() }).then((r) => check(r, 'Scene updated.'))}>
          Update the scene
        </Button>
      </div>

      <div className="rule my-3" />
      <p className="label mb-1">Narrate to the log</p>
      <textarea value={say} onChange={(e) => setSay(e.target.value)} rows={2} className="w-full" placeholder="The lamps gutter as the wind changes…" />
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span className="text-xs text-parchment-dim">To:</span>
        <Button small tone={to.length === 0 ? 'gold' : 'ghost'} onClick={() => setTo([])}>
          Everyone
        </Button>
        {players.map((p) => (
          <Button key={p.id} small tone={to.includes(p.id) ? 'gold' : 'ghost'} onClick={() => setTo(to.includes(p.id) ? to.filter((x) => x !== p.id) : [...to, p.id])}>
            {p.name}
          </Button>
        ))}
        <Button
          small
          className="ml-auto"
          disabled={!say.trim()}
          onClick={async () => {
            if (check(await send('narrate', { text: say.trim(), secretTo: to }))) setSay('');
          }}
        >
          {to.length ? 'Tell privately' : 'Narrate'}
        </Button>
      </div>

      {EXTRAS.calendar && (
        <>
      <div className="rule my-3" />
      <p className="label mb-1">Time</p>
      <div className="flex flex-wrap gap-1">
        {[
          ['+10 min', 10],
          ['+1 hour', 60],
          ['+4 hours', 240],
          ['+1 day', 1440],
          ['−10 min', -10],
        ].map(([label, m]) => (
          <Button key={label} small tone="ghost" onClick={() => void send('time:advance', { minutes: m as number }).then((r) => check(r))}>
            {label}
          </Button>
        ))}
      </div>
        </>
      )}
    </Panel>
  );
}

export function MapPanel({ view }: { view: DmView }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  return (
    <Panel tour="map" title="Map" fold="dm-map">
      <MapView places={view.places} dm onPlace={(p) => void send('place:reveal', { placeId: p.id, revealed: !p.revealed }).then((r) => check(r, p.revealed ? `${p.name} hidden.` : `${p.name} revealed.`))} />
      <p className="mt-1 text-xs text-parchment-faint">Click a place to reveal it to the players (or hide it again). Faded places are hidden.</p>
      <details className="mt-2 text-sm">
        <summary className="label cursor-pointer">Add a place</summary>
        <div className="mt-2 flex flex-col gap-1">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="py-1" />
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description" className="py-1" />
          <Button
            small
            disabled={!name.trim()}
            onClick={async () => {
              // New places land near the middle of the map, at a slightly random spot.
              const x = 30 + Math.round(Math.random() * 40);
              const y = 30 + Math.round(Math.random() * 40);
              if (check(await send('place:add', { name: name.trim(), description: desc.trim(), x, y }))) {
                setName('');
                setDesc('');
              }
            }}
          >
            Add (hidden)
          </Button>
        </div>
      </details>
    </Panel>
  );
}

export function StoryPanel({ view }: { view: DmView }) {
  const [quest, setQuest] = useState('');
  const [questText, setQuestText] = useState('');
  const [from, setFrom] = useState('');
  const [favour, setFavour] = useState('');
  const [owedTo, setOwedTo] = useState('');
  const pcs = view.characters.filter((c) => c.ownerPlayerId);

  return (
    <Panel tour="story" title={EXTRAS.favours ? 'Quests and favours' : 'Quests'} fold="dm-story">
      <ul className="mb-2 flex flex-col gap-1 text-sm">
        {view.quests.map((q) => (
          <li key={q.id}>
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={q.done} onChange={() => void send('quest:toggle', { questId: q.id }).then((r) => check(r))} className="mt-1" />
              <span className={q.done ? 'line-through opacity-60' : ''}>
                {q.title}
                {q.text && <span className="text-parchment-dim"> — {q.text}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex gap-1">
        <input value={quest} onChange={(e) => setQuest(e.target.value)} placeholder="New quest" className="min-w-0 flex-1 py-1 text-sm" />
        <input value={questText} onChange={(e) => setQuestText(e.target.value)} placeholder="Detail" className="min-w-0 flex-1 py-1 text-sm" />
        <Button
          small
          disabled={!quest.trim()}
          onClick={async () => {
            if (check(await send('quest:add', { title: quest.trim(), text: questText.trim() }))) {
              setQuest('');
              setQuestText('');
            }
          }}
        >
          Add
        </Button>
      </div>

      {EXTRAS.favours && (
        <>
      <div className="rule my-3" />
      <ul className="mb-2 flex flex-col gap-1 text-sm">
        {view.favours.map((f) => (
          <li key={f.id}>
            <span className="text-gold">{f.from}</span> owes {f.characterId ? (view.characters.find((c) => c.id === f.characterId)?.name ?? '?') : 'the party'}: {f.text}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-1">
        <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Who owes" className="min-w-0 flex-1 py-1 text-sm" />
        <select value={owedTo} onChange={(e) => setOwedTo(e.target.value)} className="py-1 text-sm" aria-label="Owed to">
          <option value="">the party</option>
          {pcs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input value={favour} onChange={(e) => setFavour(e.target.value)} placeholder="The favour" className="min-w-0 flex-1 py-1 text-sm" />
        <Button
          small
          disabled={!from.trim() || !favour.trim()}
          onClick={async () => {
            if (check(await send('favour:add', { from: from.trim(), characterId: owedTo || null, text: favour.trim() }))) {
              setFrom('');
              setFavour('');
            }
          }}
        >
          Add
        </Button>
      </div>
        </>
      )}
    </Panel>
  );
}

export function CharterPanel({ view }: { view: DmView }) {
  const ch = view.charter;
  const [lines, setLines] = useState(ch.lines.join('\n'));
  const [veils, setVeils] = useState(ch.veils.join('\n'));
  const split = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const save = (patch: Partial<typeof ch>) =>
    void send('charter:update', {
      pvp: ch.pvp,
      secretActions: ch.secretActions,
      physicalDice: ch.physicalDice,
      rareAncestries: ch.rareAncestries,
      confirmed: ch.confirmed,
      lines: split(lines),
      veils: split(veils),
      ...patch,
    }).then((r) => check(r));
  const players = view.players.filter((p) => !p.kicked && !p.isBot);

  return (
    <Panel tour="charter" title="Table charter" fold="dm-charter" startFolded={ch.confirmed} right={ch.confirmed ? <span className="text-xs text-jade">Confirmed</span> : <span className="text-xs text-vermilion-text">Not confirmed</span>}>
      <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-sm">
        <span className="label">PvP</span>
        <select value={ch.pvp} onChange={(e) => save({ pvp: e.target.value as typeof ch.pvp })} className="py-1">
          <option value="off">Off (default)</option>
          <option value="consent">With consent</option>
          <option value="open">Open</option>
        </select>
        {EXTRAS.secretsAndVeils && (
          <>
            <span className="label">Secret actions</span>
            <input type="checkbox" checked={ch.secretActions} onChange={(e) => save({ secretActions: e.target.checked })} className="justify-self-start" />
          </>
        )}
        {EXTRAS.physicalDice && (
          <>
            <span className="label">Physical dice</span>
            <input type="checkbox" checked={ch.physicalDice} onChange={(e) => save({ physicalDice: e.target.checked })} className="justify-self-start" />
          </>
        )}
        <span className="label">Rare ancestries</span>
        <input type="checkbox" checked={ch.rareAncestries} onChange={(e) => save({ rareAncestries: e.target.checked })} className="justify-self-start" />
      </div>
      {EXTRAS.secretsAndVeils && (
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
        <label>
          <span className="label">Lines (never)</span>
          <textarea value={lines} onChange={(e) => setLines(e.target.value)} rows={3} className="w-full" placeholder="One per line" />
        </label>
        <label>
          <span className="label">Veils (off-screen)</span>
          <textarea value={veils} onChange={(e) => setVeils(e.target.value)} rows={3} className="w-full" placeholder="One per line" />
        </label>
      </div>
      )}
      <div className="mt-2 flex gap-2">
        {EXTRAS.secretsAndVeils && (
          <Button small tone="ghost" onClick={() => save({})}>
            Save lines and veils
          </Button>
        )}
        {!ch.confirmed && (
          <Button small onClick={() => save({ confirmed: true })}>
            Confirm the charter
          </Button>
        )}
      </div>
      {players.length > 0 && (
        <p className="mt-2 text-xs text-parchment-dim">
          Private consent:{' '}
          {players.map((p) => `${p.name} ${{ yes: 'yes', ask: 'ask me', no: 'no' }[ch.consent?.[p.id] ?? 'ask']}`).join(' · ')}
        </p>
      )}
    </Panel>
  );
}
