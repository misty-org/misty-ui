/** The sparks inside a LevelSlider's fill and the burst a level gives when it is reached. */

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  /** Where its twinkle starts, so no two blink together. */
  phase: number;
};

type Ring = { x: number; age: number };

export type LevelScene = {
  /** The pill's width and height, and the room around it the burst may fly into. */
  width: number;
  height: number;
  room: number;
  /** The thumb's center, from the pill's start. */
  x: number;
  /** The level from 0 (the lowest) to 1. */
  power: number;
  /** The thumb's own color, for what flies outside the fill. */
  tone: string;
};

const most = 48;
const ringLife = 0.55;
const between = (low: number, high: number) => low + Math.random() * (high - low);

export function createLevelEffects() {
  let inside: Spark[] = [];
  let outside: Spark[] = [];
  let rings: Ring[] = [];
  let owed = 0;

  /** The level just reached: a ring, and sparks thrown from the thumb, more of them the higher it is. */
  function burst({ x, height, power }: LevelScene) {
    rings.push({ x, age: 0 });
    const count = Math.round(8 + power * 18);
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + between(-0.2, 0.2);
      const speed = between(50, 110) * (0.7 + power * 0.7);
      outside.push({
        x: x + Math.cos(angle) * height * 0.35,
        y: height / 2 + Math.sin(angle) * height * 0.35,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: between(0.7, 1.7),
        age: 0,
        life: between(0.35, 0.75),
        phase: 0,
      });
    }
  }

  function move(sparks: Spark[], dt: number, drag: number) {
    for (const spark of sparks) {
      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= drag;
      spark.vy *= drag;
    }
    return sparks.filter((spark) => spark.age < spark.life);
  }

  function step(scene: LevelScene, dt: number) {
    const { x, height, power } = scene;
    const lit = x + height / 2;
    // The same density at every length of the fill, and far livelier near the top.
    owed += dt * (0.035 + power ** 1.5 * 0.085) * lit;
    while (owed >= 1) {
      owed -= 1;
      if (inside.length >= most) continue;
      inside.push({
        x: between(0, lit * 0.95),
        y: between(3, height - 3),
        vx: between(6, 16) + power * between(20, 95),
        vy: between(-3, 3),
        size: between(0.4, 0.9 + power * 0.25),
        age: 0,
        life: between(0.7, 1.7),
        phase: between(0, Math.PI * 2),
      });
    }
    inside = move(inside, dt, 1).filter((spark) => spark.x < lit);
    outside = move(outside, dt, Math.exp(-4.5 * dt));
    for (const ring of rings) ring.age += dt;
    rings = rings.filter((ring) => ring.age < ringLife);
  }

  function draw(context: CanvasRenderingContext2D, scene: LevelScene) {
    const { width, height, room, x, power, tone } = scene;
    context.clearRect(0, 0, width + room * 2, height + room * 2);
    context.save();
    context.translate(room, room);

    context.save();
    context.beginPath();
    context.roundRect(0, 0, Math.min(width, x + height / 2), height, height / 2);
    context.clip();
    context.fillStyle = "white";
    for (const spark of inside) {
      const age = spark.age / spark.life;
      const twinkle = 0.65 + 0.35 * Math.sin(spark.phase + spark.age * 9);
      context.globalAlpha =
        Math.sin(age * Math.PI) * twinkle * (0.45 + 0.5 * (x > 0 ? Math.max(0, spark.x / x) : 0));
      // A fast spark leaves a short trail.
      const trail = spark.size * 2 + spark.vx * 0.09 * power;
      context.beginPath();
      context.roundRect(spark.x - trail, spark.y - spark.size, trail, spark.size * 2, spark.size);
      context.fill();
    }
    context.restore();

    context.fillStyle = tone;
    context.strokeStyle = tone;
    for (const ring of rings) {
      const age = ring.age / ringLife;
      context.globalAlpha = (1 - age) ** 2 * 0.8;
      context.lineWidth = 1.5 * (1 - age) + 0.25;
      context.beginPath();
      context.arc(ring.x, height / 2, height * 0.4 + (1 - (1 - age) ** 3) * room, 0, Math.PI * 2);
      context.stroke();
    }
    for (const spark of outside) {
      context.globalAlpha = 1 - spark.age / spark.life;
      context.beginPath();
      context.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  return { burst, step, draw };
}
