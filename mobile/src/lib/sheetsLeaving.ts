/** The sheets on their way out. iOS drops a page that is raised while another is still leaving. */
const leaving = new Set<symbol>();
const waiting = new Set<() => void>();

/** Marks a sheet as leaving, until what this returns is called. */
export function sheetLeaves() {
  const sheet = Symbol("sheet");
  leaving.add(sheet);
  return () => {
    // iOS takes the page away just after React has.
    setTimeout(() => {
      leaving.delete(sheet);
      if (leaving.size) return;
      const ready = [...waiting];
      waiting.clear();
      ready.forEach((act) => act());
    }, 50);
  };
}

/** Runs `act` at once, or when the last sheet has left. Returns a way to call it off. */
export function onceSheetsLeft(act: () => void) {
  if (!leaving.size) {
    act();
    return () => undefined;
  }
  waiting.add(act);
  return () => void waiting.delete(act);
}

/** For what a sheet's own button raises: it waits for that sheet to leave. */
export const afterSheet = (act: () => unknown) => void setTimeout(() => onceSheetsLeft(() => void act()), 30);
