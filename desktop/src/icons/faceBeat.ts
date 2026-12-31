/**
 * Moves every figure's face at the same moments, 12.5 times a second.
 *
 * The whole window is drawn again each time anything in it moves, however small, so faces that keep
 * their own time cost far more than faces that move together. The animations stay paused and are set
 * to the time of each beat, so nothing asks for the display's own rate, which can be 120 a second.
 */
const beatMs = 80;

/** The latest beat. */
export const lastBeat = () => Math.floor(performance.now() / beatMs) * beatMs;

interface Face {
  animations: readonly Animation[];
  shift: number;
}

const faces = new Set<Face>();
let timer: ReturnType<typeof setTimeout> | undefined;

function show({ animations, shift }: Face, now: number) {
  for (const animation of animations) animation.currentTime = now + shift;
}

function beat() {
  const now = lastBeat();
  for (const face of faces) show(face, now);
  timer = setTimeout(beat, now + beatMs - performance.now());
}

function follow() {
  clearTimeout(timer);
  if (faces.size && !document.hidden) beat();
}

/** Plays a face's animations on the shared beat, `shift` milliseconds in, until the returned call. */
export function playOnBeat(animations: readonly Animation[], shift: number): () => void {
  const face = { animations, shift };
  for (const animation of animations) animation.pause();
  faces.add(face);
  if (faces.size === 1) {
    document.addEventListener("visibilitychange", follow);
    follow();
  } else {
    show(face, lastBeat());
  }
  return () => {
    faces.delete(face);
    for (const animation of animations) animation.cancel();
    if (faces.size) return;
    document.removeEventListener("visibilitychange", follow);
    clearTimeout(timer);
  };
}
