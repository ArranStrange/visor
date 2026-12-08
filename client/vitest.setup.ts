// Node 25+ ships its own Web Storage globals (localStorage, sessionStorage).
// Without --localstorage-file they read as undefined, and because they already
// exist on the Node global, Vitest's jsdom environment does not overwrite them
// with jsdom's working implementations. Point them back at jsdom's storage.
const dom = (globalThis as { jsdom?: { window: Window } }).jsdom;

if (dom) {
  for (const key of ["localStorage", "sessionStorage"] as const) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      enumerable: true,
      get: () => dom.window[key],
    });
  }
}
