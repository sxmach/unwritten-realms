import { ServerStatus } from '../ui/ServerStatus.tsx';
import { SharedCounter } from '../ui/SharedCounter.tsx';
import { Title } from '../ui/Title.tsx';

/**
 * DM console placeholder. Laptop-first layout: the real panels (scene, action
 * queue, party, map, world, lore) arrive in later build steps.
 */
export function DmApp() {
  const panels = ['Scene', 'Action queue', 'Party', 'Map', 'World', 'Lore & journal'];

  return (
    <main className="mx-auto min-h-dvh max-w-6xl p-8">
      <div className="flex items-start justify-between gap-6">
        <Title subtitle="DM console" />
        <ServerStatus />
      </div>
      <div className="mt-10 flex justify-center">
        <SharedCounter />
      </div>
      <section className="mt-10 grid grid-cols-3 gap-4" aria-label="Console panels (placeholders)">
        {panels.map((name) => (
          <div
            key={name}
            className="flex h-32 items-center justify-center rounded border border-dashed border-gold/40 bg-charcoal-raised text-parchment-dim"
          >
            {name}
          </div>
        ))}
      </section>
    </main>
  );
}
