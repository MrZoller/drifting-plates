// Motion: what the visitor's device asks of websites, and what the visitor has asked of this one.
//
// A device can ask websites for less motion. The page honors that: runs, camera moves and story steps become
// cuts, and the globe does not turn by itself. But the setting is not always the visitor's own. On a work
// computer it is often switched off for everyone, and the visitor then gets a lesser site without knowing why.
// So where a device asks for less motion, and only there, the page says so and offers a way to turn motion on.
//
// The choice lasts for the visit. It is kept in the page's memory and nowhere else, because the About page
// promises that the site stores nothing in the visitor's browser.

export const LESS_MOTION = '(prefers-reduced-motion: reduce)';

// media: the browser's answer to LESS_MOTION (a MediaQueryList, or anything with `matches`).
// onChange: called when the answer or the visitor's choice changes.
export function watchMotion(media, onChange = () => {}) {
  let asked = Boolean(media.matches);      // the device asks for less motion
  let chosen = false;                      // the visitor has turned motion on for this visit
  const motion = {
    get asked() { return asked; },
    get chosen() { return chosen; },
    get still() { return asked && !chosen; },      // so the page cuts where it would have moved
    choose(on) {
      chosen = Boolean(on);
      onChange(motion);
    },
    // Reads the device's answer again, and tells the page if it has changed. Nothing else may read it.
    // A browser asked for `matches` between a change and its own telling of it can then never tell
    // (Chromium does this), and a page that asked every frame would follow the device while its control
    // did not. Here a change found is a change told, whoever finds it first: the browser's event or the
    // page's next frame.
    sync() {
      const now = Boolean(media.matches);
      if (now !== asked) {
        asked = now;
        onChange(motion);
      }
    },
  };
  if (media.addEventListener) media.addEventListener('change', motion.sync);
  else media.addListener?.(motion.sync);       // older Safari
  return motion;
}

// The words on the control. It is shown only where the device asks for less motion (`show`).
// `why` follows the name where there is room for it, so the control explains itself; `title` says the rest.
export function motionWords(motion) {
  if (motion.still) {
    return {
      show: true, pressed: false, name: 'Motion: off', why: ', as your device asks',
      title: 'Your device asks websites for less motion, so this site jumps where it would have moved. This turns motion on, for this visit.',
    };
  }
  return {
    show: motion.asked, pressed: true, name: 'Motion: on', why: '',
    title: 'Motion is on for this visit, though your device asks websites for less. This turns it off again.',
  };
}
