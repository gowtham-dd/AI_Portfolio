'use client';
import { useEffect } from 'react';
import { preloadRobotFrames } from './robotFrames';

/**
 * Downloads the Work-page robot frames in the background on any page, but only after the page
 * itself has fully loaded and the browser is idle, so it never slows the page the visitor is on.
 * Skipped when the visitor has asked the browser to save data.
 */
export default function RobotPrefetch() {
  useEffect(() => {
    const conn = navigator.connection;
    if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;

    let idleId;
    let timer;
    const start = () => {
      const run = () => preloadRobotFrames();
      if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(run, { timeout: 2500 });
      else timer = setTimeout(run, 800);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });

    return () => {
      window.removeEventListener('load', start);
      if (idleId && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      clearTimeout(timer);
    };
  }, []);
  return null;
}
