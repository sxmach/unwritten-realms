// The player app (phone). Opens on the character sheet; everything else is one
// tap away in the bottom bar (GDD "Player interface").

import { useEffect, useRef, useState } from 'react';
import { CLASSES, EXTRAS, PLAYER_TOUR } from '@ur/shared/content';
import { formatDate } from '@ur/shared/rules';
import type { PlayerView } from '@ur/shared/types';
import { DiceReveal } from '../ui/DiceReveal.tsx';
import { RulesIntro, Tour, useGuide } from '../ui/Guide.tsx';
import { Button, ConnectionDot, Field, Panel, Sheet, Toasts } from '../ui/kit.tsx';
import { MapView } from '../ui/MapView.tsx';
import { forgetToken, send, useStore } from '../ui/socket.ts';
import { check, toast } from '../ui/toast.ts';
import { ActTab } from './ActTab.tsx';
import { BagTab } from './BagTab.tsx';
import { CreateCharacter } from './CreateCharacter.tsx';
import { Join } from './Join.tsx';
import { JournalTab } from './JournalTab.tsx';
import { SheetTab } from './SheetTab.tsx';


type Tab = 'sheet' | 'act' | 'bag' | 'map' | 'journal';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'sheet', label: 'Sheet', icon: '◈' },
  { key: 'act', label: 'Act', icon: '⚔' },
  { key: 'bag', label: 'Bag', icon: '⌂' },
  { key: 'map', label: 'Map', icon: '◎' },
  { key: 'journal', label: 'Journal', icon: '✎' },
];

/** The DM asked for a roll: one tap to roll it. */
function RollPrompt({ view }: { view: PlayerView }) {
  const req = view.myRollRequests[0];
  const [entered, setEntered] = useState('');
  const [busy, setBusy] = useState(false);
  if (!req) return null;
  const physical = EXTRAS.physicalDice && view.charter.physicalDice;

  async function roll(withNumber?: number) {
    setBusy(true);
    check(await send('roll:perform', { requestId: req!.id, entered: withNumber }));
    setBusy(false);
    setEntered('');
  }

  return (
    <Sheet title={req.kind === 'death' ? 'Death save' : 'The DM asks for a roll'}>
      <p className="font-serif text-2xl">{req.label}</p>
      <p className="mt-1 text-parchment-dim">
        {req.kind === 'death'
          ? 'd20: 10 or higher succeeds. Three successes and you are stable; three failures and you die.'
          : `DC ${req.dc} · ${req.mode === 'risky' ? 'Risky check (graded result)' : EXTRAS.gradedResults ? 'Routine check' : 'Pass or fail'}${req.advantage !== 'none' ? ` · ${req.advantage}` : ''}`}
      </p>
      {req.secret && <p className="mt-1 text-sm text-indigo">The DM is not saying why.</p>}
      <Button className="mt-5 w-full text-lg" disabled={busy} onClick={() => void roll()}>
        {busy ? 'Rolling…' : 'Roll the d20'}
      </Button>
      {physical && (
        <div className="mt-3 flex gap-2">
          <input
            type="number"
            min={1}
            max={20}
            value={entered}
            onChange={(e) => setEntered(e.target.value)}
            placeholder="Physical die result"
            className="flex-1"
          />
          <Button tone="ghost" disabled={busy || !(Number(entered) >= 1 && Number(entered) <= 20)} onClick={() => void roll(Number(entered))}>
            Enter
          </Button>
        </div>
      )}
      {view.myRollRequests.length > 1 && <p className="mt-2 text-xs text-parchment-faint">{view.myRollRequests.length - 1} more waiting.</p>}
    </Sheet>
  );
}

/** A result that needs the human reroll offer (once per long rest). */
function HumanReroll({ view }: { view: PlayerView }) {
  const c = view.myCharacter;
  if (!c || c.ancestry !== 'human' || c.humanRerollUsed) return null;
  const last = [...view.rollResults].reverse().find((r) => r.characterId === c.id);
  if (!last || !last.outcome || !['failure', 'mishap', 'consequence', 'cost'].includes(last.outcome)) return null;
  if (last.mode !== 'routine' && last.mode !== 'risky') return null;
  if (Date.now() - last.at > 60_000) return null;
  return (
    <div className="mb-3 flex justify-center">
      <Button small tone="ghost" onClick={() => void send('roll:humanReroll', { resultId: last.id }).then((r) => check(r))}>
        Human: reroll that failed {last.label} (once per long rest)
      </Button>
    </div>
  );
}

function ChooseCharacter({ view, onCreated }: { view: PlayerView; onCreated: (pin: string) => void }) {
  const [mode, setMode] = useState<'choose' | 'create' | 'claim'>('choose');
  const [claimId, setClaimId] = useState('');
  const [pin, setPin] = useState('');
  if (mode === 'create') return <CreateCharacter view={view} onCreated={onCreated} onCancel={() => setMode('choose')} />;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 p-5">
      <p className="text-center text-parchment-dim">Welcome, {view.me.name}.</p>
      {view.myCharacter && (view.myCharacter.status === 'dead' || view.myCharacter.status === 'consumed') && (
        <p className="rounded border border-vermilion/60 p-3 text-sm">
          {view.myCharacter.name} is {view.myCharacter.status}. Make a new character to keep playing.
        </p>
      )}
      <Panel title="Your character">
        <div className="flex flex-col gap-3">
          <Button onClick={() => setMode('create')}>Create a new character</Button>
          {view.unclaimed.length > 0 && mode !== 'claim' && (
            <Button tone="ghost" onClick={() => setMode('claim')}>
              Play an existing character (PIN)
            </Button>
          )}
          {mode === 'claim' && (
            <form
              className="flex flex-col gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                check(await send('character:claim', { characterId: claimId, pin }), 'Welcome back.');
              }}
            >
              <Field label="Character">
                <select value={claimId} onChange={(e) => setClaimId(e.target.value)} required>
                  <option value="">Choose…</option>
                  {view.unclaimed.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({CLASSES[c.classKey]?.name})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="4-digit PIN">
                <input inputMode="numeric" pattern="\d{4}" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value)} required />
              </Field>
              <Button type="submit" disabled={!claimId || pin.length !== 4}>
                Take up this character
              </Button>
            </form>
          )}
        </div>
      </Panel>
    </main>
  );
}

function PauseButton({ view }: { view: PlayerView }) {
  return (
    <Button
      small
      tone={view.pausedAt ? 'danger' : 'quiet'}
      aria-label="Pause the game (anonymous)"
      title="Pause the game. Nobody sees who pressed it."
      onClick={() => {
        if (!view.pausedAt && confirm('Pause the game? Nobody will see that it was you.')) void send('pause:tap', {}).then((r) => check(r));
      }}
    >
      {view.pausedAt ? '❚❚ Paused' : '❚❚'}
    </Button>
  );
}

/** The DM's scene text: two lines by default so it doesn't push the screen down; tap to read it all. */
function SceneStrip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(text);
  // New scene text from the DM opens again in full once, so nobody misses it.
  if (seen !== text) {
    setSeen(text);
    setOpen(true);
  }
  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-expanded={open}
      className="block w-full border-b border-gold-dim/20 px-4 py-2 text-left font-serif text-sm italic text-parchment-dim"
    >
      <span className={open ? '' : 'line-clamp-2'}>{text}</span>
      <span className="mt-0.5 block font-sans text-[11px] not-italic text-gold/80">{open ? 'Tap to fold away' : 'Tap to read the scene'}</span>
    </button>
  );
}

export function PlayerApp() {
  const { view: anyView, ready, kicked } = useStore();
  const view = anyView?.role === 'player' ? anyView : null;
  const [tab, setTab] = useState<Tab>('sheet');
  const [pin, setPin] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const guide = useGuide('player');

  // Jump to the Act tab when a fight starts.
  const fighting = !!view?.combat.active;
  useEffect(() => {
    if (fighting) setTab('act');
  }, [fighting]);

  // Tell the player when their HP changes: in a fight the hit is easy to miss
  // while looking at the map. Reloads start fresh, so no notice for old damage.
  const hpNow = view?.myCharacter ? { id: view.myCharacter.id, hp: view.myCharacter.hp } : null;
  const lastHp = useRef<{ id: string; hp: number } | null>(null);
  useEffect(() => {
    const prev = lastHp.current;
    lastHp.current = hpNow;
    if (!prev || !hpNow || prev.id !== hpNow.id || prev.hp === hpNow.hp) return;
    const diff = hpNow.hp - prev.hp;
    if (diff < 0) toast(`You take ${-diff} damage. HP ${hpNow.hp}.`, 'error');
    else toast(`You recover ${diff} HP. HP ${hpNow.hp}.`);
  }, [hpNow?.id, hpNow?.hp]);

  if (!ready) return <p className="p-6 text-center text-parchment-dim">Connecting to the table…</p>;
  if (!view) {
    return (
      <>
        <Toasts />
        <Join kicked={kicked} />
      </>
    );
  }

  const c = view.myCharacter;
  const needsCharacter = !c || c.status === 'dead' || c.status === 'consumed';

  return (
    <div className="flex min-h-dvh flex-col">
      <Toasts />
      <DiceReveal results={view.rollResults} />
      {pin && (
        <Sheet title="Your character is ready">
          <p className="text-parchment-dim">Your character PIN. Write it down: you need it to play this character on another phone.</p>
          <p className="my-5 text-center font-sans text-5xl font-bold tracking-[0.3em] text-gold">{pin}</p>
          <p className="mb-4 text-sm text-parchment-faint">This phone remembers you automatically. If you forget the PIN, the DM can reset it.</p>
          <Button className="w-full" onClick={() => setPin(null)}>
            I've noted it. Let's play.
          </Button>
        </Sheet>
      )}

      {(needsCharacter || making) && !pin ? (
        <ChooseCharacter
          view={view}
          onCreated={(p) => {
            setPin(p);
            setMaking(false);
          }}
        />
      ) : (
        <>
          <RollPrompt view={view} />
          <header data-tour="header" className="bar-top sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-2">
            <div className="min-w-0">
              <p className="truncate font-serif text-gold">{view.scene.title || view.campaignName}</p>
              {EXTRAS.calendar && <p className="truncate text-[11px] text-parchment-faint">{formatDate(view.gameMinutes)}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                small
                tone="quiet"
                aria-label="How to play"
                className="min-w-9"
                title="The rules and a tour of the app"
                onClick={() => {
                  setTab('sheet');
                  guide.replayRules();
                  guide.replayTour();
                }}
              >
                ?
              </Button>
              <ConnectionDot />
              <PauseButton view={view} />
            </div>
          </header>
          {view.pausedAt && (
            <p className="bg-vermilion-dim/60 px-4 py-2 text-center text-sm">Someone pressed pause. The game waits for the DM.</p>
          )}
          {view.scene.narration && tab !== 'journal' && (
            <SceneStrip text={view.scene.narration} />
          )}

          <main data-tour="main" className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-28">
            <HumanReroll view={view} />
            {tab === 'sheet' && c && <SheetTab c={c} />}
            {tab === 'act' && c && <ActTab view={view} />}
            {tab === 'bag' && c && <BagTab c={c} />}
            {tab === 'map' && (
              <Panel title="Party map">
                <MapView places={view.places} />
                {view.places.length === 0 && <p className="mt-2 text-sm text-parchment-dim">Nothing discovered yet. The DM reveals places as you find them.</p>}
                <ul className="mt-3 flex flex-col gap-2 text-sm">
                  {view.places.map((p) => (
                    <li key={p.id}>
                      <span className="font-serif text-gold">{p.name}</span> — <span className="text-parchment-dim">{p.description}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {tab === 'journal' && <JournalTab view={view} />}
            {tab === 'sheet' && (
              <div className="mt-4 flex justify-center gap-2">
                <Button
                  small
                  tone="quiet"
                  onClick={() => {
                    if (confirm('Leave this table on this phone? You can come back with your character PIN.')) {
                      forgetToken('player');
                      location.reload();
                    }
                  }}
                >
                  Leave on this phone
                </Button>
              </div>
            )}
          </main>

          <nav
            className="bar-bottom fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 pb-[env(safe-area-inset-bottom)]"
            aria-label="Player tabs"
          >
            {TABS.map((t) => {
              const badge = t.key === 'act' && view.combat.active;
              return (
                <button
                  key={t.key}
                  data-tour={`tab-${t.key}`}
                  type="button"
                  onClick={() => setTab(t.key)}
                  aria-current={tab === t.key ? 'page' : undefined}
                  className={`tab-btn relative flex min-h-14 flex-col items-center justify-center gap-0.5 font-serif text-xs ${tab === t.key ? 'text-gold' : 'text-parchment-dim'}`}
                >
                  <span className="text-lg leading-none" aria-hidden="true">
                    {t.icon}
                  </span>
                  {t.label}
                  {badge && <span className="absolute top-2 right-[30%] h-2 w-2 rounded-full bg-vermilion" />}
                </button>
              );
            })}
          </nav>
        </>
      )}

      {/* First visit: the rules before anything else, then a tour once the character sheet is up. */}
      {!guide.rulesDone && <RulesIntro role="player" onDone={guide.finishRules} />}
      {guide.rulesDone && !guide.tourDone && !needsCharacter && !making && !pin && <Tour steps={PLAYER_TOUR} onDone={guide.finishTour} />}
    </div>
  );
}
