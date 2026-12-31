/** Coalesce streamed edits, appended rows and late layout changes into one read per frame. */
export function observeScrollContent(
  viewport: HTMLElement,
  adjust: () => void,
) {
  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      adjust();
    });
  };
  const resize = new ResizeObserver(schedule);
  resize.observe(viewport);
  for (const child of viewport.children) resize.observe(child);
  const mutations = new MutationObserver((records) => {
    for (const record of records) {
      if (record.target !== viewport) continue;
      for (const child of record.removedNodes)
        if (child instanceof Element) resize.unobserve(child);
      for (const child of record.addedNodes)
        if (child instanceof Element) resize.observe(child);
    }
    schedule();
  });
  mutations.observe(viewport, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  viewport.addEventListener("scroll", schedule, { passive: true });
  schedule();
  return () => {
    viewport.removeEventListener("scroll", schedule);
    cancelAnimationFrame(frame);
    mutations.disconnect();
    resize.disconnect();
  };
}

/** Notify the containing transcript synchronously after an explicit navigation command. */
export function commitScrollPosition(target: Element) {
  target.dispatchEvent(new Event("misty:scroll-position", { bubbles: true }));
}

/** Distinguish upward input from layout shifts that also fire native scroll events. */
export function observeScrollIntent(
  viewport: HTMLElement,
  navigate: () => void,
) {
  let dragging = false;
  let upwardUntil = 0;
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  const upward = () => {
    // Wheel and keyboard events precede the browser's asynchronous scroll.
    upwardUntil = performance.now() + 350;
  };
  viewport.addEventListener(
    "wheel",
    (event) => {
      if (event.deltaY < 0 && !event.ctrlKey) upward();
      else if (event.deltaY > 0) upwardUntil = 0;
    },
    options,
  );
  viewport.addEventListener(
    "keydown",
    (event) => {
      if (
        ["ArrowUp", "PageUp", "Home"].includes(event.key) ||
        (event.shiftKey && event.key === " ")
      )
        upward();
    },
    options,
  );
  let touchY = 0;
  viewport.addEventListener(
    "touchstart",
    (event) => {
      touchY = event.touches[0].clientY;
    },
    options,
  );
  viewport.addEventListener(
    "touchmove",
    (event) => {
      const next = event.touches[0].clientY;
      if (next > touchY) upward();
      touchY = next;
    },
    options,
  );
  viewport.addEventListener(
    "pointerdown",
    (event) => {
      dragging = event.pointerType === "mouse" && event.target === viewport;
    },
    options,
  );
  const release = () => {
    dragging = false;
  };
  window.addEventListener("pointerup", release, options);
  window.addEventListener("pointercancel", release, options);
  window.addEventListener("blur", release, options);
  viewport.addEventListener(
    "misty:scroll-position",
    () => {
      upwardUntil = 0;
      navigate();
    },
    options,
  );

  return {
    movingUp: () => dragging || performance.now() < upwardUntil,
    disconnect: () => listeners.abort(),
  };
}
