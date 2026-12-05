let portrait = false;
const listeners = new Set<(locked: boolean) => void>();

export function isPortrait(): boolean {
  return portrait;
}

export function bindOrientation(): void {
  const apply = () => {
    portrait = window.innerHeight > window.innerWidth;
    document.body.classList.toggle("is-portrait", portrait);
    listeners.forEach((fn) => fn(portrait));
  };
  window.addEventListener("resize", apply);
  window.addEventListener("orientationchange", apply);
  apply();
}

export function onPortrait(fn: (locked: boolean) => void): () => void {
  listeners.add(fn);
  fn(portrait);
  return () => listeners.delete(fn);
}
