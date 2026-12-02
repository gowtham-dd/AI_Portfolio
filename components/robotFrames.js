'use client';

/**
 * One shared store for the Work-page robot frames.
 *
 * The frames are downloaded once per visit and kept in memory as decoded images, so the
 * /projects page can draw them straight away instead of fetching 200+ files when it opens.
 *  - every page starts a background download once the page has fully loaded and the browser is idle
 *    (see RobotPrefetch), so by the time a visitor reaches /projects the frames are already here;
 *  - /projects calls `prioritize(frame)` so, if a visitor lands there directly, the frames nearest the
 *    robot's current position come first;
 *  - the files are also cached by the browser for a year (vercel.json), so a refresh or a later
 *    visit reads them from disk. Bump VERSION whenever the frames change.
 * Frames are full quality, unchanged.
 */

export const FRAME_COUNT = 240;
export const FIRST_USED = 29; // frames before this are never shown on the page
const VERSION = 2;
const CONCURRENCY = 6;
const src = (i) => `/robot-seq/f${String(i + 1).padStart(4, '0')}.webp?v=${VERSION}`;

const frames = new Array(FRAME_COUNT);
const listeners = new Set();
let queue = null; // frame indices still to fetch, in fetch order
let active = 0;
// Images requested before the page's load event hold that event back (the tab keeps spinning),
// so until the page has loaded only a first handful of frames is fetched; the rest follow after.
const BEFORE_LOAD = 16;
let started = 0;
let pageLoaded = false;
if (typeof window !== 'undefined') {
  const markLoaded = () => {
    pageLoaded = true;
    pump();
  };
  if (document.readyState === 'complete') pageLoaded = true;
  else window.addEventListener('load', markLoaded, { once: true });
}

function pump() {
  while (queue && active < CONCURRENCY && queue.length && (pageLoaded || started < BEFORE_LOAD)) {
    const i = queue.shift();
    if (frames[i]) continue;
    active++;
    started++;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      // decode now, off the critical path, so the first draw on /projects never stalls
      const done = () => {
        frames[i] = img;
        active--;
        listeners.forEach((fn) => fn(i));
        pump();
      };
      img.decode ? img.decode().then(done, done) : done();
    };
    img.onerror = () => {
      active--;
      pump();
    };
    img.src = src(i);
  }
}

/** start (or continue) loading every used frame; safe to call any number of times */
export function preloadRobotFrames() {
  if (typeof window === 'undefined') return;
  if (!queue) {
    queue = [];
    for (let i = FIRST_USED; i < FRAME_COUNT; i++) queue.push(i);
  }
  pump();
}

/** reorder what is left so frames nearest `frame` load first, then start loading */
export function prioritize(frame) {
  preloadRobotFrames();
  queue.sort((a, b) => Math.abs(a - frame) - Math.abs(b - frame));
  pump();
}

export const getFrame = (i) => frames[i];

/** nearest frame that has loaded, or -1 */
export function nearestLoaded(i) {
  if (frames[i]) return i;
  for (let d = 1; d < FRAME_COUNT; d++) {
    if (frames[i - d]) return i - d;
    if (frames[i + d]) return i + d;
  }
  return -1;
}

/** called with the frame index each time a frame finishes loading; returns an unsubscribe */
export function onFrameLoaded(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
