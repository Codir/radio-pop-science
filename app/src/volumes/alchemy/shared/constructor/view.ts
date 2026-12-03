/**
 * The constructor on stage: up to three pieces in a triangle, joined by strings of moving beads while they make a
 * particle and drifting apart while they do not; a ring around a piece is its colour charge; the name plate stands
 * to the right.
 */
import { BoxGeometry, Group, Mesh, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { damp, toOverlay, type ChapterContext } from '@/engine/api';
import { K, type ColorToken } from '@/style';
import { Text3D } from '@/text';
import type { Outcome, Piece } from './model';

const SLOTS = 3;
const BEADS = 22;
const RADIUS = 0.85;
/** Distance of a piece from the middle: held together / loose. */
const SPREAD = { bound: 1.7, loose: 2.9 };
const ANGLES = [Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6];

export interface ConstructorView {
  readonly group: Group;
  show(pieces: readonly Piece[], outcome: Outcome, instant: boolean): void;
  /** A large notice in the middle of the stage (why nothing was made); `null` takes it away. */
  alert(message: string | null): void;
  /** A small particle leaves the cluster (a decay). */
  emit(): void;
  update(dt: number, t: number): void;
}

export function createConstructorView(ctx: ChapterContext, binding: ColorToken): ConstructorView {
  const group = new Group();
  group.name = 'constructor';
  const sphere = new SphereGeometry(RADIUS, 40, 28);
  const torus = new TorusGeometry(RADIUS * 1.3, 0.07, 10, 64);
  const bead = new SphereGeometry(0.085, 10, 8);
  // the antiparticle bar over a letter, drawn as its own mesh: the combining mark does not sit on a 3D glyph
  const dash = new BoxGeometry(0.42, 0.07, 0.04);
  const dashMaterial = K.flat('white');

  const label = (size: number): Text3D => {
    const text = new Text3D('', {
      font: 'display', size, color: 'white', anchorX: 'center', anchorY: 'middle', billboard: true, rich: false,
    });
    toOverlay(text);
    return text;
  };

  // one material per colour: pieces come and go many times in one visit
  const bodies = new Map<ColorToken, ReturnType<typeof K.toon>>();
  const rings = new Map<ColorToken, ReturnType<typeof K.flat>>();
  const cached = <M>(map: Map<ColorToken, M>, color: ColorToken, make: () => M): M => {
    let m = map.get(color);
    if (m === undefined) map.set(color, (m = make()));
    return m;
  };

  const slots = Array.from({ length: SLOTS }, () => {
    const node = new Group();
    const body = new Mesh(sphere, K.toon({ color: 'slate', gloss: 0.5 }));
    const ring = new Mesh(torus, K.flat('red'));
    const text = label(0.7);
    text.position.set(0, 0, RADIUS + 0.15);
    const bar = new Mesh(dash, dashMaterial);
    bar.position.set(0, 0.4, RADIUS + 0.2);
    node.add(body, ring, text, bar);
    node.visible = false;
    group.add(node);
    return { node, body, ring, text, bar, scale: 0, used: false };
  });

  const beadMaterial = K.glow({ color: binding, intensity: 1.4, whiten: 0, keepHue: true });
  const strings = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => ({
    a: a!,
    b: b!,
    beads: Array.from({ length: BEADS }, () => {
      const m = new Mesh(bead, beadMaterial);
      m.visible = false;
      group.add(m);
      return m;
    }),
  }));

  const flyer = new Mesh(bead, K.glow({ color: 'cyan', intensity: 2.2, whiten: 0 }));
  flyer.visible = false;
  group.add(flyer);
  let flight = 1;

  const plate = new Group();
  const symbol = label(1.2);
  const name = label(0.42);
  name.position.set(0, -1.05, 0);
  plate.add(symbol, name);
  plate.position.set(5.6, 0.3, 0);
  group.add(plate);

  // the notice stands over the pieces: a dark plate and large lines, on the overlay layer
  const notice = new Group();
  const back = new Mesh(new PlaneGeometry(1, 1), K.flat('ink'));
  const words = label(0.55);
  words.color = 'amber';
  words.position.z = 0.25; // clear of the plate at any orbit angle
  toOverlay(back);
  notice.add(back, words);
  notice.position.set(0.6, 0, 2.4);
  notice.visible = false;
  group.add(notice);
  let noticeScale = 0;
  let noticeOn = false;

  /** Breaks a message into lines of at most about 26 characters. */
  const wrap = (message: string): string[] =>
    message.split(' ').reduce<string[]>((lines, word) => {
      const last = lines.at(-1);
      if (last !== undefined && last.length + word.length < 26) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
      return lines;
    }, []);

  let count = 0;
  let bound = false;
  let spread = SPREAD.loose;
  const across = new Vector3();
  const side = new Vector3();

  return {
    group,
    show(pieces, outcome, instant) {
      count = pieces.length;
      bound = outcome.bound;
      slots.forEach((slot, i) => {
        const piece = pieces[i];
        slot.used = piece !== undefined;
        if (!piece) return;
        slot.body.material = cached(bodies, piece.color, () => K.toon({ color: piece.color, gloss: 0.5 }));
        slot.ring.visible = piece.ring !== null && outcome.bound;
        const ring = piece.ring;
        if (ring) slot.ring.material = cached(rings, ring, () => K.flat(ring));
        slot.text.text = piece.symbol.replace('\u0304', '');
        slot.bar.visible = piece.anti;
        if (instant) slot.scale = 1;
      });
      symbol.text = outcome.bound ? outcome.symbol : '?';
      name.text = outcome.bound ? outcome.name : '';
      if (instant) spread = bound ? SPREAD.bound : SPREAD.loose;
    },
    alert(message) {
      noticeOn = message !== null;
      if (message === null) return;
      const lines = wrap(message);
      words.text = lines.join('\n');
      back.scale.set(Math.max(...lines.map((l) => l.length)) * 0.31 + 1, lines.length * 0.75 + 0.9, 1);
      noticeScale = 0.6;
    },
    emit() {
      flight = 0;
    },
    update(dt, t) {
      const calm = ctx.reducedMotion;
      spread = damp(spread, bound ? SPREAD.bound : SPREAD.loose, 5, dt);
      slots.forEach((slot, i) => {
        slot.scale = damp(slot.scale, slot.used ? 1 : 0, 9, dt);
        slot.node.visible = slot.scale > 0.02;
        slot.node.scale.setScalar(Math.max(slot.scale, 1e-4));
        const r = count === 1 && slot.used ? 0 : spread;
        // a pair stands side by side, a triple in a triangle
        const angle = count === 2 ? Math.PI * (1 - i) : ANGLES[i]!;
        const wobble = calm ? 0 : (bound ? 0.08 : 0.22) * Math.sin(t * (bound ? 3.1 : 1.2) + i * 2.1);
        slot.node.position.set(Math.cos(angle) * r, Math.sin(angle) * r + wobble, 0);
        slot.ring.rotation.set(calm ? 0.3 : 0.3 * Math.sin(t + i), calm ? 0 : t * 0.6 + i, 0);
      });
      for (const s of strings) {
        const on = bound && slots[s.a]!.used && slots[s.b]!.used;
        const from = slots[s.a]!.node.position;
        across.subVectors(slots[s.b]!.node.position, from);
        side.set(-across.y, across.x, 0).normalize();
        s.beads.forEach((m, k) => {
          m.visible = on;
          if (!on) return;
          const f = (k + 0.5) / BEADS;
          const wave = Math.sin(f * Math.PI * 6 - (calm ? 0 : t * 7)) * 0.22 * Math.sin(f * Math.PI);
          m.position.copy(from).addScaledVector(across, f).addScaledVector(side, wave);
        });
      }
      noticeScale = damp(noticeScale, noticeOn ? 1 : 0, 12, dt);
      notice.visible = noticeScale > 0.05;
      notice.scale.setScalar(Math.max(noticeScale, 1e-4));
      // the plate faces the camera as its lines do, or the end of a line sinks into it
      if (notice.visible) notice.quaternion.copy(ctx.camera.camera.quaternion);
      flight = Math.min(flight + dt / 1.1, 1);
      flyer.visible = flight < 1;
      flyer.position.set(flight * 7, -flight * 4.5, 1);
      flyer.scale.setScalar(2.2 * (1 - flight) + 0.4);
    },
  };
}
