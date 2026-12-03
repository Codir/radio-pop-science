# Quarks and Preons Chapters Implementation Plan

> **For agentic workers:** executed inline (superpowers:executing-plans). Steps use `- [ ]`.

**Goal:** Two constructor chapters, `quarks` and `preons`, in volume `alchemy`, published to GitHub Pages.
**Architecture:** Pure models in `sim/{quarks,preons}`; one shared constructor scene in `shared/constructor/`;
each chapter is manifest + labels + a model adapter; texts come from the chapter documents.
**Tech Stack:** TypeScript, three.js, the course engine, vitest, `tools/content`.
**Spec:** `docs/superpowers/specs/2026-12-03-quarks-preons-design.md`

## Global Constraints
- Platform and other volumes unchanged (only the volume-folder test list may change).
- Texts in chapter documents; Ukrainian; units international; decimal comma.
- Preons are marked as a hypothesis on every step.
- Published build contains only the volume `alchemy`.

## Review Focus
- Coloured (non-white) combination: no particle, a reason is shown.
- Mixed preon + antipreon, or fewer than 3: no particle, a reason.
- uuu/ddd/sss with spin 1/2: refused (Pauli).
- Add to a full constructor / remove from empty / decay with nothing decayable: nothing breaks.
- Re-entering a step resets its start state.

- [ ] Task 1: `sim/quarks` — `hadron(parts, spin)`, `canDecay`, `decay(parts, i)`, quests; tests first.
- [ ] Task 2: `sim/preons` — `composite(parts)`, quests; tests first.
- [ ] Task 3: shared constructor scene + dock + board.
- [ ] Task 4: documents, chapters, volume journey; `tools/content/regen.sh`, doccheck green.
- [ ] Task 5: typecheck, lint, test, build, browser check in both HUD modes; review.
- [ ] Task 6: commit, push `nuclear-alchemy`, rebuild alchemy-only `gh-pages`, verify the live site.
