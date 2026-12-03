/**
 * What the two constructor chapters (`quarks`, `preons`) give the shared scene (`scene.ts`): the pieces that can
 * be added, what the assembled pieces make, and the quests. No three.js here — the adapters are unit-tested.
 */
import type { ColorToken } from '@/style';

export interface Piece {
  readonly symbol: string;
  readonly color: ColorToken;
  /** The ring around the piece: its colour charge; null = none. */
  readonly ring: ColorToken | null;
  readonly anti: boolean;
}

export type Outcome =
  | { readonly bound: true; readonly symbol: string; readonly name: string; readonly rows: readonly (readonly string[])[] }
  | { readonly bound: false; readonly message: string };

/** The dock's choices at the moment of «Додати». */
export interface Choice {
  readonly kind: string;
  readonly anti: boolean;
  readonly color: string;
}

export interface ConstructorModel {
  readonly max: number;
  readonly kinds: readonly { readonly id: string; readonly label: string }[];
  /** Colour-charge choices; empty = the order of the pieces decides. */
  readonly colors: readonly { readonly id: string; readonly label: string }[];
  /** The caption of the higher-spin switch; null = no switch. */
  readonly spinLabel: string | null;
  /** The caption of the decay button; null = no button. */
  readonly decayLabel: string | null;
  pieces(): readonly Piece[];
  outcome(high: boolean): Outcome;
  add(choice: Choice): void;
  removeLast(): void;
  clear(): void;
  canDecay(): boolean;
  /** Decays one piece; the text says what happened, null when nothing can. */
  decay(): string | null;
  /** The start of a step: its quest's pieces (none in the free step). */
  enter(step: string): void;
  /** Symbol of the particle the step asks for; null in the free step. */
  goal(step: string): string | null;
}
