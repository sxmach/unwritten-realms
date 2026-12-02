import { useConnected } from './socket.ts';

/** A small badge showing whether the live connection to the game server is up. */
export function ServerStatus() {
  const connected = useConnected();

  return (
    <p className="inline-flex items-center gap-2 text-sm text-parchment-dim" role="status">
      <span
        className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-gold' : 'bg-vermilion'}`}
        aria-hidden="true"
      />
      {connected ? 'Live connection' : 'Connecting…'}
    </p>
  );
}
