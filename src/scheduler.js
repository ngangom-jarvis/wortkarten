// Spaced-repetition scheduler: pure functions, time is always passed in.
// State of a word: { level: number, due: number (ms since epoch) }.
// A word with no state (never seen) is due.
(function (root) {
  const MINUTE = 60 * 1000;
  const DAY = 24 * 60 * MINUTE;

  // Interval after answering "known", per level. The LAST entry is the cap.
  const INTERVALS = [10 * MINUTE, 1 * DAY, 3 * DAY, 7 * DAY, 14 * DAY];
  const MAX_LEVEL = INTERVALS.length - 1;
  // Fixed short delay before a missed word comes back.
  const AGAIN_DELAY = 1 * MINUTE;

  function isDue(state, now) {
    if (!state || typeof state.due !== "number") return true;
    return state.due <= now;
  }

  function answerKnown(state, now) {
    const current = state && Number.isInteger(state.level) ? state.level : -1;
    const level = Math.min(Math.max(current + 1, 0), MAX_LEVEL);
    return { level, due: now + INTERVALS[level] };
  }

  function answerAgain(state, now) {
    return { level: 0, due: now + AGAIN_DELAY };
  }

  const api = { INTERVALS, MAX_LEVEL, AGAIN_DELAY, isDue, answerKnown, answerAgain };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Scheduler = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
