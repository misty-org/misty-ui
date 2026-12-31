import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  project,
  rubberBand,
  springAt,
  springDuration,
  springEasing,
  springPath,
  springs,
  type SpringConfig,
} from "@misty-ui/shared/gestures/spring";

function integrate(config: SpringConfig, from: number, to: number, velocity: number, t: number) {
  const dt = 1 / 20000;
  let x = from;
  let v = velocity;
  for (let time = 0; time < t; time += dt) {
    const force = -config.stiffness * (x - to) - config.damping * v;
    v += (force / config.mass) * dt;
    x += v * dt;
  }
  return { value: x, velocity: v };
}

describe("springAt", () => {
  const cases: Array<[string, SpringConfig]> = [
    ["under damped", { stiffness: 300, damping: 12, mass: 1 }],
    ["critically damped", { stiffness: 100, damping: 20, mass: 1 }],
    ["over damped", { stiffness: 100, damping: 40, mass: 1 }],
  ];
  for (const [name, config] of cases) {
    it(`matches a numeric integration when ${name}`, () => {
      for (const t of [0.05, 0.2, 0.5]) {
        const exact = springAt(config, 0, 100, 400, t);
        const numeric = integrate(config, 0, 100, 400, t);
        expect(exact.value).toBeCloseTo(numeric.value, 0);
        expect(exact.velocity).toBeCloseTo(numeric.velocity, -1);
      }
    });
  }

  it("starts where it was let go, at the speed it had", () => {
    const start = springAt(springs.snappy, 40, 0, -250, 0);
    expect(start.value).toBeCloseTo(40, 6);
    expect(start.velocity).toBeCloseTo(-250, 6);
  });

  it("comes to rest at its target", () => {
    for (const config of Object.values(springs)) {
      const end = springAt(config, 0, 320, 0, 3);
      expect(end.value).toBeCloseTo(320, 1);
      expect(Math.abs(end.velocity)).toBeLessThan(1);
    }
  });
});

describe("springDuration and springPath", () => {
  it("takes no time when already at rest", () => {
    expect(springDuration(springs.sheet, 10, 10, 0)).toBe(0);
    expect(springPath(springs.sheet, 10, 10, 0)).toEqual({ values: [10], duration: 0 });
  });

  it("settles within the rest it was given", () => {
    const duration = springDuration(springs.snappy, 0, 400, 0);
    const settled = springAt(springs.snappy, 0, 400, 0, duration);
    expect(Math.abs(settled.value - 400)).toBeLessThanOrEqual(0.5);
    expect(duration).toBeGreaterThan(0.1);
    expect(duration).toBeLessThan(1.5);
  });

  it("carries a flick on before turning back", () => {
    const { values } = springPath(springs.snappy, 0, 0, 2000);
    expect(Math.max(...values)).toBeGreaterThan(10);
    expect(values[values.length - 1]).toBe(0);
  });

  it("ends exactly on its target, one value a frame", () => {
    const { values, duration } = springPath(springs.gentle, 0, 300, 0);
    expect(values[0]).toBe(0);
    expect(values[values.length - 1]).toBe(300);
    expect(values.length).toBeGreaterThanOrEqual(Math.ceil(duration * 60));
  });
});

describe("springEasing", () => {
  it("runs from 0 to 1", () => {
    const { easing, duration } = springEasing(springs.sheet);
    expect(easing.startsWith("linear(0,")).toBe(true);
    expect(easing.endsWith(", 1)")).toBe(true);
    expect(duration).toBeGreaterThan(100);
  });

  it("is what the theme's spring variables hold", () => {
    const theme = readFileSync(join(import.meta.dirname, "../../styles/theme.css"), "utf8");
    for (const [name, config] of Object.entries(springs)) {
      const { easing, duration } = springEasing(config);
      expect(theme).toContain(`--ease-spring-${name}: ${easing};`);
      expect(theme).toContain(`--duration-spring-${name}: ${duration}ms;`);
    }
  });
});

describe("rubberBand", () => {
  it("follows the finger at first and never passes the dimension", () => {
    expect(rubberBand(1, 800)).toBeCloseTo(0.55, 1);
    expect(rubberBand(10_000, 800)).toBeLessThan(800);
    expect(rubberBand(-200, 800)).toBeCloseTo(-rubberBand(200, 800), 6);
    expect(rubberBand(200, 800)).toBeLessThan(200);
    expect(rubberBand(50, 0)).toBe(0);
  });
});

describe("project", () => {
  it("carries a flick past the finger in its direction", () => {
    expect(project(0)).toBe(0);
    expect(project(1000)).toBeCloseTo(499, 0);
    expect(project(-1000)).toBeCloseTo(-499, 0);
    expect(project(1000, 0.99)).toBeLessThan(project(1000));
  });
});
