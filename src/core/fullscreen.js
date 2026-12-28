/** Celá obrazovka. V Chrome skryje aj lištu systému, na mobile otočí hru na šírku a na počítači nechá Esc hre. */
const D = globalThis.document, el = () => D.documentElement;
export const canFull = () => !!(D.fullscreenEnabled || D.webkitFullscreenEnabled);
export const isFull = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
export async function setFull(on, touch) {
  try {
    if (!on) { if (isFull()) await (D.exitFullscreen ?? D.webkitExitFullscreen).call(D); return; }
    if (!isFull()) await (el().requestFullscreen ?? el().webkitRequestFullscreen)?.call(el(), { navigationUI: 'hide' });
    if (touch) await screen.orientation?.lock?.('landscape'); else await navigator.keyboard?.lock?.(['Escape', 'ControlLeft', 'KeyW', 'KeyS', 'KeyD', 'KeyA', 'KeyR', 'KeyF']);
  } catch { /* prehliadač to nedovolil, hrá sa ďalej v okne */ }
}
export const onFull = (f) => { for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, f); };
