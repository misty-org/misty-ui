import { afterEach, describe, expect, it, vi } from "vitest";
import { createMover, crossfadeDuration } from "./motion";
import { easingAt, easings, tweenPath } from "@misty-ui/shared/gestures/spring";

afterEach(() => {
  delete document.documentElement.dataset.reduceMotion;
});

describe("Material easings", () => {
  it("start at 0 and end at 1", () => {
    for (const easing of Object.values(easings)) {
      expect(easingAt(easing, 0)).toBe(0);
      expect(easingAt(easing, 1)).toBe(1);
    }
  });

  it("solve the curve for x as CSS does", () => {
    expect(easingAt([0, 0, 1, 1], 0.3)).toBeCloseTo(0.3, 5);
    expect(easingAt(easings.emphasized, 0.5)).toBeGreaterThan(0.85);
    expect(easingAt(easings.emphasizedAccelerate, 0.5)).toBeLessThan(0.3);
  });

  it("only rise along the way", () => {
    for (const easing of Object.values(easings)) {
      let previous = 0;
      for (let step = 1; step <= 100; step += 1) {
        const value = easingAt(easing, step / 100);
        expect(value).toBeGreaterThanOrEqual(previous - 1e-6);
        previous = value;
      }
    }
  });
});

describe("tweenPath", () => {
  it("samples sixty frames a second and lands exactly on its target", () => {
    const path = tweenPath(easings.emphasized, 0, 31.5, 300);
    expect(path.duration).toBe(0.3);
    expect(path.values).toHaveLength(19);
    expect(path.values[0]).toBe(0);
    expect(path.values[path.values.length - 1]).toBe(31.5);
  });

  it("takes no time when there is nowhere to go", () => {
    expect(tweenPath(easings.emphasized, 4, 4, 300)).toEqual({
      values: [4],
      duration: 0,
    });
  });
});

function element() {
  const node = document.createElement("div");
  const animate = vi.fn(() => {
    const animation = {
      currentTime: 0,
      cancel: vi.fn(),
      onfinish: null as null | (() => void),
    };
    return animation as unknown as Animation;
  });
  node.animate = animate as unknown as typeof node.animate;
  return { node, animate };
}

describe("Mover.animate", () => {
  it("plays a tween as a linear track of its sampled frames", () => {
    const { node, animate } = element();
    const mover = createMover(node);
    void mover.animate({ x: 31.5, opacity: 0 }, { tween: { duration: 300, easing: "emphasized" } });
    expect(animate).toHaveBeenCalledOnce();
    const [frames, timing] = animate.mock.calls[0] as unknown as [
      Keyframe[],
      KeyframeAnimationOptions,
    ];
    expect(timing).toEqual({ duration: 300, easing: "linear" });
    expect(frames[frames.length - 1]).toEqual({
      transform: "translate3d(31.5px, 0px, 0)",
      opacity: 0,
    });
  });

  it("jumps with reduced motion", async () => {
    document.documentElement.dataset.reduceMotion = "true";
    const { node, animate } = element();
    const mover = createMover(node);
    await mover.animate({ x: 100, opacity: 0 });
    expect(animate).not.toHaveBeenCalled();
    expect(mover.get()).toMatchObject({ x: 100, opacity: 0 });
  });

  it("cross-fades the opacity with reduced motion and fade, while the rest jumps", () => {
    document.documentElement.dataset.reduceMotion = "true";
    const { node, animate } = element();
    const mover = createMover(node, { opacity: 0 });
    void mover.animate({ x: 0, opacity: 1 }, { fade: true });
    const [frames, timing] = animate.mock.calls[0] as unknown as [
      Keyframe[],
      KeyframeAnimationOptions,
    ];
    expect(timing.duration).toBe(crossfadeDuration);
    expect(frames[0].opacity).toBe(0);
    expect(frames[frames.length - 1].opacity).toBe(1);
    expect(new Set(frames.map((frame) => frame.transform))).toEqual(
      new Set(["translate3d(0px, 0px, 0)"]),
    );
  });

  it("jumps with fade when the opacity has nowhere to go", async () => {
    document.documentElement.dataset.reduceMotion = "true";
    const { node, animate } = element();
    const mover = createMover(node);
    await mover.animate({ x: 40 }, { fade: true });
    expect(animate).not.toHaveBeenCalled();
  });
});
