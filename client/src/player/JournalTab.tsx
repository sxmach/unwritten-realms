// The Journal (GDD Decision 50): session log, quests, favours, notes (personal,
// party, secret), plus the table charter and this player's private consent.

import { useState } from 'react';
import { EXTRAS } from '@ur/shared/content';
import type { PlayerView } from '@ur/shared/types';
import { Button, Panel } from '../ui/kit.tsx';
import { LogList } from '../ui/LogList.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

const SCOPE_LABEL = { personal: 'Personal (only you)', party: 'Party (everyone)', secret: 'Secret (you and the DM)' };

export function JournalTab({ view }: { view: PlayerView }) {
  const [scope, setScope] = useState<'personal' | 'party' | 'secret'>('personal');
  const [text, setText] = useState('');
  const myFavours = view.favours.filter((f) => !f.characterId || f.characterId === view.myCharacter?.id);

  return (
    <div className="flex flex-col gap-6">
      <Panel title="The story so far">
        <LogList log={view.log} className="max-h-[50dvh]" />
      </Panel>

      {view.quests.length > 0 && (
        <Panel title="Quests">
          <ul className="flex flex-col gap-2">
            {view.quests.map((q) => (
              <li key={q.id} className={q.done ? 'opacity-50' : ''}>
                <p className="font-serif">
                  {q.done ? '✓ ' : '◇ '}
                  {q.title}
                </p>
                {q.text && <p className="text-sm text-parchment-dim">{q.text}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {EXTRAS.favours && myFavours.length > 0 && (
        <Panel title="Favours owed">
          <ul className="flex flex-col gap-1 text-sm">
            {myFavours.map((f) => (
              <li key={f.id}>
                <span className="text-gold">{f.from}</span> owes {f.characterId ? 'you' : 'the party'}: {f.text}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Notes">
        <ul className="mb-3 flex flex-col gap-2 text-sm">
          {view.notes.map((n) => (
            <li key={n.id} className="border-l-2 border-gold-dim/50 pl-2">
              <span className="label mr-1">{n.scope === 'party' ? 'Party' : n.scope === 'secret' ? 'Secret' : 'Personal'}</span>
              {n.text}
            </li>
          ))}
          {view.notes.length === 0 && <li className="text-parchment-dim">No notes yet.</li>}
        </ul>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="w-full" placeholder="Write a note…" maxLength={2000} />
        <div className="mt-2 flex gap-2">
          <select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)} className="flex-1 py-1 text-sm" aria-label="Who can read this note">
            {Object.entries(SCOPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <Button
            small
            disabled={!text.trim()}
            onClick={async () => {
              if (check(await send('note:add', { scope, text: text.trim() }))) setText('');
            }}
          >
            Save
          </Button>
        </div>
      </Panel>

      <Panel title="Table charter">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="label pt-0.5">PvP</dt>
          <dd>{{ off: 'Off — no harming each other’s characters', consent: 'With consent', open: 'Open' }[view.charter.pvp]}</dd>
          {EXTRAS.secretsAndVeils && (
            <>
              <dt className="label pt-0.5">Secrets</dt>
              <dd>{view.charter.secretActions ? 'Secret actions on' : 'Secret actions off'}</dd>
            </>
          )}
          {EXTRAS.secretsAndVeils && view.charter.lines.length > 0 && (
            <>
              <dt className="label pt-0.5">Lines</dt>
              <dd>{view.charter.lines.join(' · ')}</dd>
            </>
          )}
          {EXTRAS.secretsAndVeils && view.charter.veils.length > 0 && (
            <>
              <dt className="label pt-0.5">Veils</dt>
              <dd>{view.charter.veils.join(' · ')}</dd>
            </>
          )}
        </dl>
        <div className="rule my-3" />
        <p className="mb-2 text-sm">Can your character be killed or permanently ruined by another player? (Private: only the DM sees this.)</p>
        <div className="grid grid-cols-3 gap-2">
          {(['yes', 'ask', 'no'] as const).map((v) => (
            <Button key={v} small tone={view.charter.myConsent === v ? 'gold' : 'ghost'} onClick={() => void send('charter:consent', { consent: v }).then((r) => check(r))}>
              {{ yes: 'Yes', ask: 'Ask me', no: 'No' }[v]}
            </Button>
          ))}
        </div>
      </Panel>
    </div>
  );
}
