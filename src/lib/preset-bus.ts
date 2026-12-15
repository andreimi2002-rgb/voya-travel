/**
 * Canal minimal între secțiunile statice (categorii, destinații) și configuratorul React.
 * Dacă un click are loc înainte ca configuratorul să fie încărcat, preselecția este păstrată
 * și aplicată la montare.
 */
import type { CategoryId } from '../data/categories.ts';

export type Preset = { vacationType?: CategoryId; country?: string };
type Listener = (preset: Preset) => void;

let pending: Preset | null = null;
const listeners = new Set<Listener>();

export function sendPreset(preset: Preset): void {
  if (listeners.size === 0) { pending = { ...pending, ...preset }; return; }
  listeners.forEach(l => l(preset));
}

export function onPreset(listener: Listener): () => void {
  listeners.add(listener);
  if (pending) { const p = pending; pending = null; listener(p); }
  return () => { listeners.delete(listener); };
}
