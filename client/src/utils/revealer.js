const TICK_MS = 35;
// Show the waiting text at a rate that would clear it in about this long
const CATCH_UP_MS = 1000;
const MIN_CHARS_PER_MS = 0.12;

// Text arrives from the server in uneven bursts. This plays it back word by word
// at a steady pace, speeding up when it falls behind so it never lags the answer.
export const createRevealer = (onText) => {
  let target = '';
  let shown = 0;
  let closing = null;
  let timer = null;
  let lastTick = 0;

  const instant = () =>
    document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stop = () => {
    clearInterval(timer);
    timer = null;
  };

  const tick = () => {
    // Paced by the clock, not by ticks: slow devices show bigger steps, not a longer wait
    const elapsed = performance.now() - lastTick;
    lastTick = performance.now();
    const waiting = target.length - shown;
    if (waiting > 0) {
      let next = instant() ? target.length : shown + Math.ceil(elapsed * Math.max(MIN_CHARS_PER_MS, waiting / CATCH_UP_MS));
      // Finish the word we landed in
      while (next < target.length && !/\s/.test(target[next])) next += 1;
      shown = Math.min(next, target.length);
      onText(target.slice(0, shown));
    } else {
      stop();
      closing?.();
    }
  };

  const start = () => {
    if (timer) return;
    lastTick = performance.now();
    timer = setInterval(tick, TICK_MS);
  };

  return {
    push(text) {
      target += text;
      start();
    },
    // Resolves once everything received so far is on screen
    finish() {
      return new Promise((resolve) => {
        closing = resolve;
        start();
      });
    },
    stop,
  };
};
