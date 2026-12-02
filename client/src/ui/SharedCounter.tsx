import { useEffect, useState } from 'react';
import { socket, useConnected } from './socket.ts';

/**
 * Step 2 test counter: tap the button on any screen and every connected
 * screen updates. The page never changes the number itself; it asks the
 * server, and shows whatever value the server sends back.
 */
export function SharedCounter() {
  const [value, setValue] = useState<number | null>(null);
  const connected = useConnected();

  useEffect(() => {
    const onUpdate = ({ value }: { value: number }) => setValue(value);
    socket.on('counter:update', onUpdate);
    return () => {
      socket.off('counter:update', onUpdate);
    };
  }, []);

  return (
    <section
      className="flex flex-col items-center gap-3 rounded border border-gold/40 bg-charcoal-raised px-6 py-5"
      aria-label="Shared test counter"
    >
      <p className="text-xs uppercase tracking-[0.2em] text-parchment-dim">Shared test counter</p>
      <p className="font-sans text-5xl tabular-nums text-gold" aria-live="polite">
        {value ?? '–'}
      </p>
      <button
        type="button"
        onClick={() => socket.emit('counter:increment', {})}
        disabled={!connected}
        className="min-h-11 rounded border border-gold px-6 text-parchment hover:bg-gold/15 active:bg-gold/25 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Add one
      </button>
    </section>
  );
}
