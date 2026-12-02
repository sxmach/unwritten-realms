// Small pop-up messages ("toasts") for errors and confirmations.

import { useSyncExternalStore } from 'react';
import type { CommandReply } from '@ur/shared/types';

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'error';
}

let toasts: Toast[] = [];
let next = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(text: string, tone: Toast['tone'] = 'info') {
  const id = next++;
  toasts = [...toasts, { id, text, tone }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, tone === 'error' ? 5000 : 2500);
}

/** Show the server's error, if any. Returns true when the command worked. */
export function check(reply: CommandReply, success?: string): boolean {
  if (!reply.ok) {
    toast(reply.error, 'error');
    return false;
  }
  if (success) toast(success);
  return true;
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
  );
}
