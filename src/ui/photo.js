// Wazo — photo mode (GDD §4.13, level 14): the HTML layer hides for a moment, the
// camera clicks, the scene (canvas only, no need bubble / hand / HUD) is copied
// x4 nearest-neighbour (720x1280 PNG). Then a "Partager" button: Web Share needs a
// fresh gesture, so sharing / downloading only happens when the player taps it.
// Nothing is sent over the network.

import { TUNING } from '../data/tuning.js';
import { audio } from '../core/audio.js';
import { capturePNG, shareOrDownload, photoFilename } from '../core/renderer.js';
import { h } from './dom.js';
import { tt } from './texts-ui.js';

const CAPTURE_DELAY_MS = 120; // after the click, once the HTML layer is hidden

/** Take a photo of the current scene (Style drawer button). */
export function takePhoto(app) {
  const ui = app.ui;
  const scene = app.scene;
  if (!scene || typeof scene.render !== 'function' || app.photoBusy) return;
  app.photoBusy = true;
  ui.closeDrawer();
  ui.setPhotoMode(true);
  audio.sfx('shutter');
  const P = TUNING.photo || { scale: 4, hideUiMs: 1000 };
  const shown = Date.now();
  let blob = null;
  const restore = () => {
    ui.setPhotoMode(false);
    app.photoBusy = false;
    const st = app.session.state;
    if (blob) {
      showPhoto(app, blob);
      app.act({ type: 'photoTaken' }); // the photo exists: wish "Prends-moi en photo !" done
    } else {
      ui.toast(tt('photo.error', {}, st));
    }
  };
  setTimeout(() => {
    let pending;
    try {
      // the scene alone, drawn right now into the screen canvas, then copied x4
      app.screen.drawFrame((ctx) => scene.render(ctx, { photo: true }));
      pending = capturePNG(app.screen.canvas, P.scale, app.screen.worldBox());
    } catch (err) {
      pending = Promise.reject(err);
    }
    pending
      .then((b) => {
        blob = b;
      })
      .catch((err) => console.warn('[photo]', err))
      .finally(() => setTimeout(restore, Math.max(0, P.hideUiMs - (Date.now() - shown))));
  }, CAPTURE_DELAY_MS);
}

/** Preview + "Partager" (share sheet if the browser can share files, else a PNG download). */
export function showPhoto(app, blob) {
  const st = app.session.state;
  const url = URL.createObjectURL(blob);
  const filename = photoFilename(st.bird.name, new Date(app.session.now()));
  app.ui.popup({
    kind: 'photo',
    title: tt('photo.ready', {}, st),
    body: h('img', { class: 'photo-preview', src: url, alt: st.bird.name, draggable: 'false' }),
    buttons: [{
      label: tt('photo.share', {}, st),
      primary: true,
      // called inside the tap: the share sheet keeps its user gesture
      onClick: () => {
        shareOrDownload(blob, filename, { title: tt('app.title', {}, st) })
          .then((res) => {
            if (res === 'cancelled') return;
            app.ui.toast(tt(res === 'shared' ? 'photo.shared' : 'photo.saved', {}, app.session.state));
          })
          .catch(() => app.ui.toast(tt('photo.error', {}, app.session.state)));
      },
    }],
    okLabel: tt('ui.close', {}, st),
    onClose: () => setTimeout(() => URL.revokeObjectURL(url), 1000),
  });
}
