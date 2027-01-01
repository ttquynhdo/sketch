---
name: creating-lessons
description: Use when adding or redrawing lessons in the Sketch app - a new object, a new scene, filling up the library, "soạn bài", "thêm món", "thêm cảnh", "vẽ bài mới" - including when the owner names the thing already or wants it today.
---

# Creating lessons

The owner chooses twice: what to draw, then how it looks. They judge the look from a picture, because words hide what they would have wanted otherwise (which lamp? which cat?). Nothing is added to the app before the second yes.

This is the whole process for lesson content: it takes the place of superpowers:brainstorming and superpowers:writing-plans. Follow `CLAUDE.md`, and the design document it names.

| Stage | Result | Ends when |
|---|---|---|
| 1. Choose | A scene or topic | The owner picks |
| 2. Settle | A list of objects | Same message as 1 or 3 |
| 3. Design | A picture of each lesson | **The owner says yes to the pictures** |
| 4. Build | Lessons in the app | Tests pass |
| 5. Check | Lessons tried in the app | Nothing serious is open |
| 6. Hand over | The owner draws it | The owner decides on releasing |

## 1. Choose

Ask what they feel like drawing. Offer two or three directions, each with a rough text sketch and your pick. If they have named the objects already, go to 2.

## 2. Settle

Say which objects exist (`src/content/index.ts`) and which are new, and about how many steps a scene takes: the sum of its objects and background. One batch is one scene, or at most five objects.

## 3. Design

Write the real lesson files, but leave them out of `src/content/index.ts`. Draw them:

```
node .claude/skills/creating-lessons/sheet.mjs <folder outside the repository> <lesson file>...
```

`<id>-sheet.png` shows every step, its hint dots and the finished drawing; `<id>.png` is the finished drawing alone. What the tool prints under a lesson needs a look too. Look at every sheet and redraw until:

- the finished drawing reads at once as the thing, and has the charm of the existing ones;
- every ringed end is either joined or meant to be free;
- the dots still suggest each stroke. The sheet shows a whole step at once, the app one stroke at a time. If they do not, split the stroke or simplify it;
- each hint says what its strokes do.

An object begins with its sketch: one to three steps of construction strokes only, the big simple shapes a beginner could find in the finished picture (`<id>-shapes.png` shows them over it). Each has the name of its shape as `part`, and a `why` that says how to see it. What sketching is for, and how each level shows it, is in section 6 of the design document.

In a scene, strokes behind an object stay visible. Plan lines so that none passes through a slot, and any object can go in any slot. If a large object would have to stand across a line, leave that line out and ground the object another way, such as a rug.

Have the `sketch-lesson-reviewer` agent review the files and the sheets. Fix what it finds, then draw and look again.

Then **stop and show the owner the finished pictures**, with the choices you made for them (kind, pose, viewpoint) and the English names. Ask for a yes or changes. When they want to draw it today, the same question may also ask for the yes to release; it holds only if the pictures do not change afterwards.

## 4. Build

List the lessons in `src/content/index.ts`. If the choice differs from the planned list in the design document, update that list. Run the tests and the build.

## 5. Check

1. In the app, draw one lesson through at level 1, and open each at levels 2, 3 and 4, in both orientations.
2. Put each new object in a slot of an existing scene.

If a fix changes a finished drawing visibly, show the owner again.

## 6. Hand over

Report in this order: the pictures; what was checked; what was not, always naming the iPad; the one decision that is theirs, usually releasing it (see Releasing in `CLAUDE.md`). A check that could not be done is listed as not done.
