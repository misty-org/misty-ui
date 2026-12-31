export type MemberState = "possible" | "waiting" | "active" | "failed";

/** One recognizer taking part in a touch: what the arena asks of it while the finger is down. */
export type ArenaMember = {
  name?: string;
  requireFail: readonly string[];
  preventScroll: boolean;
  state: MemberState;
  move(event: PointerEvent): void;
  win(event: PointerEvent): void;
  lose(): void;
  end(event: PointerEvent, cancelled: boolean): void;
  pointerDown?(event: PointerEvent, pointers: ReadonlyMap<number, PointerPoint>): void;
  pointerUp?(event: PointerEvent, pointers: ReadonlyMap<number, PointerPoint>): void;
};

export type PointerPoint = { x: number; y: number };

const suppressClicksFor = 400;

/**
 * The one arena every touch passes through. Recognizers join it as the press bubbles from the
 * innermost element out, so the innermost asks first; a recognizer that names others in its
 * `requireFail` waits until each of them has given up (or never joined) before it may take the
 * touch. The first to be granted it wins and every other fails.
 */
class GestureArena {
  members: ArenaMember[] = [];
  pointers = new Map<number, PointerPoint>();
  winner: ArenaMember | null = null;
  private last: PointerEvent | null = null;
  private installed = false;
  private restoreSelect: string | null = null;

  install(): void {
    if (this.installed || typeof window === "undefined") return;
    this.installed = true;
    document.addEventListener("pointerdown", this.onDown, { capture: true, passive: true });
    window.addEventListener("pointermove", this.onMove, { capture: true, passive: true });
    window.addEventListener("pointerup", this.onUp, { capture: true, passive: true });
    window.addEventListener("pointercancel", this.onCancel, { capture: true, passive: true });
  }

  join(member: ArenaMember, event: PointerEvent): void {
    if (this.members.includes(member)) return;
    member.state = this.winner ? "failed" : "possible";
    this.members.push(member);
    this.last = event;
  }

  has(name: string): boolean {
    return this.members.some((member) => member.name === name);
  }

  request(member: ArenaMember, event: PointerEvent): boolean {
    if (member.state === "failed" || member.state === "active") return member.state === "active";
    if (this.winner) {
      member.state = "failed";
      member.lose();
      return false;
    }
    if (this.blocked(member)) {
      member.state = "waiting";
      return false;
    }
    this.grant(member, event);
    return true;
  }

  fail(member: ArenaMember): void {
    if (member.state === "failed") return;
    const wasWinner = this.winner === member;
    member.state = "failed";
    if (wasWinner) return;
    const next = this.members.find((other) => other.state === "waiting" && !this.blocked(other));
    if (next && this.last && !this.winner) this.grant(next, this.last);
  }

  preventsScroll(): boolean {
    return Boolean(this.winner?.preventScroll);
  }

  private blocked(member: ArenaMember): boolean {
    return this.members.some(
      (other) =>
        other !== member &&
        other.name !== undefined &&
        member.requireFail.includes(other.name) &&
        other.state !== "failed",
    );
  }

  private grant(member: ArenaMember, event: PointerEvent): void {
    this.winner = member;
    member.state = "active";
    for (const other of this.members) {
      if (other === member || other.state === "failed") continue;
      other.state = "failed";
      other.lose();
    }
    if (event.pointerType === "mouse") {
      window.getSelection()?.removeAllRanges();
      this.restoreSelect = document.documentElement.style.userSelect;
      document.documentElement.style.userSelect = "none";
    }
    member.win(event);
  }

  private reset(): void {
    this.members = [];
    this.pointers.clear();
    this.winner = null;
    this.last = null;
    if (this.restoreSelect !== null) {
      document.documentElement.style.userSelect = this.restoreSelect;
      this.restoreSelect = null;
    }
  }

  private onDown = (event: PointerEvent) => {
    if (event.isPrimary || this.pointers.size === 0) this.reset();
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.last = event;
    if (this.pointers.size > 1) {
      for (const member of [...this.members]) {
        if (member.state !== "failed") member.pointerDown?.(event, this.pointers);
      }
    }
  };

  private onMove = (event: PointerEvent) => {
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.last = event;
    for (const member of [...this.members]) {
      if (member.state !== "failed") member.move(event);
    }
  };

  private finish(event: PointerEvent, cancelled: boolean) {
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.delete(event.pointerId);
    for (const member of [...this.members]) {
      if (member.state !== "failed") member.pointerUp?.(event, this.pointers);
    }
    if (this.pointers.size > 0) return;
    const members = [...this.members];
    const winner = this.winner;
    for (const member of members) {
      if (member === winner || member.state !== "failed") member.end(event, cancelled);
    }
    if (winner && !cancelled) suppressNextClick();
    this.reset();
  }

  private onUp = (event: PointerEvent) => this.finish(event, false);
  private onCancel = (event: PointerEvent) => this.finish(event, true);
}

function suppressNextClick() {
  const release = () => {
    window.removeEventListener("click", swallow, true);
    window.removeEventListener("pointerdown", release, true);
    window.clearTimeout(timer);
  };
  const swallow = (click: MouseEvent) => {
    click.preventDefault();
    click.stopImmediatePropagation();
    release();
  };
  window.addEventListener("click", swallow, true);
  window.addEventListener("pointerdown", release, true);
  const timer = window.setTimeout(release, suppressClicksFor);
}

export const arena = new GestureArena();
