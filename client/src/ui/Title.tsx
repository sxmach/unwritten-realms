import { GAME_TITLE } from '@ur/shared/content';

/** The game title in Devanagari with its English subtitle. */
export function Title({ subtitle }: { subtitle: string }) {
  return (
    <header className="text-center">
      <p className="font-serif text-3xl text-gold" lang="hi">
        {GAME_TITLE.devanagari}
      </p>
      <h1 className="mt-1 font-serif text-xl text-parchment">{GAME_TITLE.english}</h1>
      <p className="mt-3 text-sm uppercase tracking-[0.2em] text-parchment-dim">{subtitle}</p>
    </header>
  );
}
