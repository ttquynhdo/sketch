# Sketch

A guided-drawing PWA for one person, a Vietnamese beginner drawing on an iPad with Apple Pencil.

Talk to the owner in Vietnamese, in plain language. Code, comments and commits are in English.

## One home for every fact

Each fact is written in one place, and everything else points there. Before writing something down, look for its home; when it changes, change it there only. This goes for code, documents, agent instructions and memory notes.

| What | Where |
|---|---|
| What the app is for, priorities, what to avoid, constraints, planned content | `docs/superpowers/specs/2026-12-31-sketch-coach-design.md` (in Vietnamese). Read sections 1 to 3 before changing anything a person sees or hears |
| What to try on the iPad, open questions, known defects, next plan | `docs/superpowers/plans/2026-12-31-first-playable-checkpoint.md` |
| How a lesson is made, from idea to app | `.claude/skills/creating-lessons/SKILL.md` |
| How lessons and screens are judged | `.claude/agents/sketch-lesson-reviewer.md`, `.claude/agents/sketch-ux-reviewer.md` |
| Commands and dev server ports | `package.json`, `.claude/launch.json` |
| Routes | `src/app.tsx` |
| Shape of a lesson, and its limits | `src/content/types.ts`, `src/content/validate.ts` |
| Level names | `src/screens/draw/LevelPicker.tsx` |
| Words the app never uses | `tests/language.ts` |
| Stage size | `STAGE_ASPECT` in `src/geometry/path.ts` |
| The bird of the logo | `src/screens/home/Bird.tsx`. The icons in `public/` are drawn from it by `npm run icons` |
| Interface colors | the variables at the top of `src/styles.css` |
| Releasing | the end of this file |

Finished plans in `docs/superpowers/plans/` are history: do not update them, and do not rely on them.

Two copies are allowed, because each has a reason: a saved drawing keeps its own strokes and name, so that it survives changes to the lesson; and a value that CSS and TypeScript both need may appear in each, if a test compares them.

## How it fits together

- `src/content/`: objects and scenes as data
- `src/scene/compose.ts`: turns an object, or a scene with its objects, into guide steps
- `src/guide/`: the drawing session, as pure functions
- `src/drawing/`: canvas, pen input and palm rejection, PNG export
- `src/storage/`: everything the person makes
- `src/screens/`: the interface

Object coordinates are in the object's own frame, 0 to 1. Everything drawn or measured is in stage units, where the height is 1.

## Lessons

To add or redraw an object or a scene, use the `creating-lessons` skill. Do not rename or reuse an `id`: saved drawings refer to it.

## Saved drawings come first

Drawings exist only on the iPad (IndexedDB), with no backup. Losing one is the worst bug this app can have.

- A change to `Drawing`, `InProgress`, `Settings` or `Session` must still read what earlier versions stored. Add a test with an old record.
- A new version never reloads an open page (`src/updates.ts`).

## Releasing

Live at https://sketch.quynhdo.me, on Vercel (team `4me`, project `sketch`). Vercel is connected to the GitHub repository: a push to `main` builds the app and puts it live. Nothing else is needed, and no `vercel deploy`.

- A push to `main` is a release. Ask the owner before every push.
- Before it, the tests and the build pass. After it, wait for the deployment to be ready, then compare the live files with `dist/`.

The browser pane is not an iPad. Say what was not tried on a real one.
