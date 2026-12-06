// The Bag tab: slot-based inventory (GDD Decision 40) and money (Decision 41).

import { EXTRAS } from '@ur/shared/content';
import { deriveSheet, itemFor, slotsForLine } from '@ur/shared/rules';
import type { CharacterSheet } from '@ur/shared/types';
import { Bar, Button, Panel } from '../ui/kit.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

export function BagTab({ c }: { c: CharacterSheet }) {
  const d = deriveSheet(c);
  return (
    <div className="flex flex-col gap-6">
      <Panel title="Carrying" right={EXTRAS.burden && <span className={`text-sm tabular-nums ${d.burdened ? 'text-vermilion-text' : 'text-parchment-dim'}`}>{d.slotsUsed} / {d.slotsMax} slots</span>}>
        <Bar value={d.slotsMax - d.slotsUsed} max={d.slotsMax} />
        {d.burdened && <p className="mt-2 text-sm text-vermilion-text">Burdened: speed halved, and 1 exhaustion per day of travel.</p>}
        <ul className="mt-3 flex flex-col divide-y divide-gold-dim/20">
          {c.inventory.map((line) => {
            const item = itemFor(line);
            const slots = slotsForLine(item?.slots ?? 1, item?.stack ?? 1, line.quantity);
            const equipable = item && ['weapon', 'armour', 'shield'].includes(item.kind);
            return (
              <li key={line.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate">
                    {line.equipped && <span className="mr-1 text-gold">⚔</span>}
                    {line.name}
                    {line.quantity > 1 && <span className="text-parchment-dim"> × {line.quantity}</span>}
                  </p>
                  <p className="text-xs text-parchment-faint">
                    {slots} slot{slots === 1 ? '' : 's'}
                    {item?.damage && ` · ${item.damage.count}d${item.damage.sides}`}
                    {item?.properties?.length ? ` · ${item.properties.join(', ')}` : ''}
                    {item?.armour && ` · AC ${item.armour.base}${item.armour.addPhurti ? ' + Phurti' : ''}`}
                    {item?.shieldBonus && ` · +${item.shieldBonus} AC`}
                    {item?.text && ` · ${item.text}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {equipable && (
                    <Button small tone={line.equipped ? 'gold' : 'ghost'} onClick={() => void send('inventory:equip', { lineId: line.id, equipped: !line.equipped }).then((r) => check(r))}>
                      {line.equipped ? 'Equipped' : 'Equip'}
                    </Button>
                  )}
                  <Button
                    small
                    tone="quiet"
                    aria-label={`Drop ${line.name}`}
                    onClick={() => {
                      if (confirm(`Drop ${line.name}? It will be gone.`)) void send('inventory:drop', { lineId: line.id }).then((r) => check(r));
                    }}
                  >
                    ✕
                  </Button>
                </div>
              </li>
            );
          })}
          {c.inventory.length === 0 && <li className="py-2 text-parchment-dim">Nothing.</li>}
        </ul>
      </Panel>
      <Panel title="Purse">
        <div className="grid grid-cols-3 gap-2 text-center">
          {(['gold', 'silver', 'copper'] as const).map((k) => (
            <div key={k} className="rounded border border-gold-dim/40 py-2">
              <div className="text-xl font-bold tabular-nums">{c.coins[k]}</div>
              <div className="label">{k}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-parchment-faint">10 copper = 1 silver, 10 silver = 1 gold. Prices are in silver.</p>
      </Panel>
    </div>
  );
}
