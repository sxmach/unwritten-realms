import { ServerStatus } from './ServerStatus.tsx';
import { Title } from './Title.tsx';

/** Development menu linking to the two screens. Players will normally arrive via QR code. */
export function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 p-6">
      <Title subtitle="Development menu" />
      <nav className="flex w-full flex-col gap-3">
        <a
          href="/dm"
          className="rounded border border-gold/60 px-4 py-3 text-center text-parchment hover:bg-charcoal-raised"
        >
          DM console (laptop)
        </a>
        <a
          href="/play"
          className="rounded border border-gold/60 px-4 py-3 text-center text-parchment hover:bg-charcoal-raised"
        >
          Player app (phone)
        </a>
      </nav>
      <ServerStatus />
    </main>
  );
}
