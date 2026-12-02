import { useEffect, useState } from 'react';
import type { HealthResponse } from '@ur/shared/types';

type Status = 'checking' | 'online' | 'offline';

/** A small badge proving the page can reach the game server. */
export function ServerStatus() {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((body) => setStatus(body.ok ? 'online' : 'offline'))
      .catch(() => setStatus('offline'));
  }, []);

  const label = {
    checking: 'Checking server…',
    online: 'Server connected',
    offline: 'Server not reachable',
  }[status];

  const dot = {
    checking: 'bg-parchment-dim',
    online: 'bg-gold',
    offline: 'bg-vermilion',
  }[status];

  return (
    <p className="inline-flex items-center gap-2 text-sm text-parchment-dim" role="status">
      <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </p>
  );
}
