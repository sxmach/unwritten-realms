import { ServerStatus } from '../ui/ServerStatus.tsx';
import { SharedCounter } from '../ui/SharedCounter.tsx';
import { Title } from '../ui/Title.tsx';

/**
 * Player app placeholder. Designed for a 375 px phone first. The bottom bar
 * mirrors the GDD's phone layout (Sheet, Act, Bag, Map, Journal); the tabs come alive later.
 */
export function PlayerApp() {
  const tabs = ['Sheet', 'Act', 'Bag', 'Map', 'Journal'];

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
        <Title subtitle="Player" />
        <p className="max-w-xs text-center text-parchment-dim">
          Your character sheet will appear here once you join a session.
        </p>
        <SharedCounter />
        <ServerStatus />
      </main>
      <nav
        className="grid grid-cols-5 border-t border-gold/30 bg-charcoal-raised pb-[env(safe-area-inset-bottom)]"
        aria-label="Player tabs (placeholders)"
      >
        {tabs.map((tab) => (
          <span key={tab} className="py-4 text-center text-sm text-parchment-dim">
            {tab}
          </span>
        ))}
      </nav>
    </div>
  );
}
