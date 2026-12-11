// What a page can only know in the browser, read with useSyncExternalStore: the server and the hydrating
// render take the server's value, so the HTML matches; a page reached by a link inside the site (no
// hydration) takes the browser's value from its first render, so it is drawn once, as it will stay.
const reduceQuery = "(prefers-reduced-motion: reduce)";

export const onMotionChange = (change: () => void) => {
  const query = window.matchMedia(reduceQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
export const motionAllowed = () => !window.matchMedia(reduceQuery).matches;
export const motionReduced = () => window.matchMedia(reduceQuery).matches;

/** For a value that never changes once in the browser. */
export const never = () => () => {};
export const inBrowser = () => true;
export const onServer = () => false;
