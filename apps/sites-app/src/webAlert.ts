// Browser version only: phones get real push notifications from the server.
// In the browser we listen for live changes and play a chime plus a system notification.
import { Platform } from 'react-native';

let ctx: AudioContext | null = null;

/** Must be called from a click: browsers block sound until the person interacts. */
export async function enableWebAlerts(): Promise<boolean> {
  if (Platform.OS !== 'web') return true;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = ctx ?? new AC();
    await ctx.resume();
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
    chime();
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export const webAlertsOn = () => Platform.OS !== 'web' || ctx?.state === 'running';

function chime() {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  [0, 0.32, 0.64, 1.2, 1.52, 1.84].forEach((d, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.frequency.value = i % 2 ? 660 : 988;
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.6, t + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.28);
    o.connect(g).connect(ctx!.destination);
    o.start(t + d);
    o.stop(t + d + 0.3);
  });
}

export function webAlert(title: string, body: string) {
  if (Platform.OS !== 'web') return;
  chime();
  try {
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
      new Notification(title, { body, lang: 'ar', dir: 'rtl' });
    }
  } catch { /* some browsers only allow notifications from a service worker */ }
}
