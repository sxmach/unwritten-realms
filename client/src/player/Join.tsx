// Joining (GDD Decision 52): scan the QR code, type a name, play. No account.

import { useState } from 'react';
import { GAME_TITLE } from '@ur/shared/content';
import { Button, Field, Panel } from '../ui/kit.tsx';
import { saveToken, send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

export function Join({ kicked }: { kicked: string | null }) {
  const fromUrl = new URLSearchParams(window.location.search).get('s') ?? '';
  const [code, setCode] = useState(fromUrl);
  const [name, setName] = useState(localStorage.getItem('ur.name') ?? '');
  const [busy, setBusy] = useState(false);

  async function join() {
    setBusy(true);
    const reply = await send('session:join', { code: code.trim().toUpperCase(), name: name.trim() });
    setBusy(false);
    if (!check(reply)) return;
    if (reply.ok && reply.data) {
      saveToken('player', String(reply.data.token));
      localStorage.setItem('ur.name', name.trim());
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-5">
      <header className="text-center">
        <p className="font-serif text-4xl text-gold" lang="hi">
          {GAME_TITLE.devanagari}
        </p>
        <h1 className="mt-1 font-serif text-2xl">{GAME_TITLE.english}</h1>
        <div className="rule mx-auto mt-4 w-40" />
      </header>
      {kicked && <p className="rounded border border-vermilion/60 bg-vermilion-dim/30 p-3 text-sm">{kicked}</p>}
      <Panel title="Join the table">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void join();
          }}
        >
          {!fromUrl && (
            <Field label="Session code">
              <input value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" placeholder="e.g. K7QPM" required />
            </Field>
          )}
          <Field label="Your name">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="What should the table call you?" required autoFocus />
          </Field>
          <Button type="submit" disabled={busy || !name.trim() || !code.trim()}>
            {busy ? 'Joining…' : 'Join'}
          </Button>
          {fromUrl && <p className="text-center text-xs text-parchment-faint">Session {fromUrl}</p>}
        </form>
      </Panel>
    </main>
  );
}
