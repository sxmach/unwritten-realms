// A class emblem in a cast-bronze medallion: a quick way to tell characters
// apart on the phone and the DM console. Original line drawings, one per class;
// an unknown class gets a lamp flame. Drawn in a 48×48 box with currentColor.

const GLYPHS: Record<string, string> = {
  // Yoddha: a curved talwar with its hand guard.
  yoddha: 'M15 35C21 26 28 17 38 8C35 18 29 27 19 38Z M11 31L21 41 M13 39L9 43',
  // Rakshaka: a round dhal shield with four bosses.
  rakshaka: 'M24 9A15 15 0 1 1 23.9 9Z M24 15A9 9 0 1 1 23.9 15Z M24 20.5V21 M27.5 24H27 M24 27.5V27 M20.5 24H21',
  // Dhanurdhara: a drawn bow with an arrow nocked.
  dhanurdhara: 'M16 7C35 13 35 35 16 41 M16 7L28 24L16 41 M9 24H41 M41 24L36 20 M41 24L36 28',
  // Chora: a katar, the punch dagger, and a crescent moon.
  chora: 'M24 6L29 27H19Z M17 30H31 M17 38H31 M19 30V38 M29 30V38 M38 8A6 6 0 1 0 42 17A5 5 0 1 1 38 8Z',
  // Vaidya: a lotus over still water.
  vaidya: 'M24 10C30 18 30 27 24 33C18 27 18 18 24 10Z M24 33C16 32 11 26 10 19C17 20 22 25 24 33Z M24 33C32 32 37 26 38 19C31 20 26 25 24 33Z M12 38Q24 42 36 38',
  // Tantrik: a trishul.
  tantrik: 'M24 8V42 M14 9C14 19 18 22 24 22C30 22 34 19 34 9 M24 8L21 13 M24 8L27 13 M20 42H28',
};
// Default: the flame of a diya.
const FLAME = 'M24 8C30 16 32 22 28 29C26 33 22 33 20 29C16 22 18 16 24 8Z M13 34Q24 40 35 34L32 40H16Z';

export function Emblem({ classKey, size = 56, className = '' }: { classKey: string; size?: number; className?: string }) {
  return (
    <span className={`medallion inline-flex shrink-0 items-center justify-center rounded-full ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 48 48" width={size * 0.62} height={size * 0.62} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path d={GLYPHS[classKey] ?? FLAME} />
      </svg>
    </span>
  );
}
