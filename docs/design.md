# Interface design

This guide records the look of the workbench and the reasons behind it.
The styles live in `frontend/src/styles`, and `frontend/src/style.css` only imports them in order.
The current direction was chosen on 2026-12-25, after the earlier navy panels, blue-to-purple gradients, and small uppercase labels read as generic.

## The idea

The course teaches containers, so the interface is a container yard.
Every phase of the course has its own paint, and every module is a numbered container.
The overview draws the learner's own yard: loaded modules are painted, the rest are faded, and a crane lifts the module that comes next.
Nothing on it is decoration for its own sake; each part shows real progress and opens a real page.

## Four materials

Use these before inventing a new surface.

| Material | What it is for |
| --- | --- |
| Ground | The page itself. Headings, explanations, and settings sit here without a box, separated by space and rules. |
| Sheet | A flat, square-cornered manifest for reading, lists, and forms. It has a shadow and no border. |
| Steel | A painted, corrugated container: a module, a lesson heading, a lab. Use the `steel` class with a `paint-N` class. |
| Signal | One yellow. It marks the main action, the current place, and the next lesson, and nothing else. |

Do not nest a sheet in a sheet, and do not put a row of equal cards where a list or a table says the same thing.
Keep steel for things that hold something: phases, modules, activities, and labs.

## Color

- `paint-0` to `paint-5` follow the six course phases, in order; `paintOf` in `Load.tsx` finds the paint for a module.
- `--paint` is a surface under white lettering, and `--paint-text` is the same hue made readable as text on the ground.
- Red, amber, and green carry results only, and always beside a word or an icon.
- The sidebar stays dark in both themes, like a gate beside the yard.
- Text colors pass 4.5:1 on the ground, sheets, and buttons.
  In places, red, amber, and green fall just below that on `--bg-deep` and `--surface-hover`, so keep small colored text off those two.
- The terminal's background in `terminalTheme.ts` must equal `--term-bg`.

## Type

- Archivo is the lettering: headings, numbers, and labels painted on steel.
  It is a variable font, and `font-stretch` narrows it as it grows.
- Atkinson Hyperlegible Next is for reading.
  Its zeros are slashed and its letters are hard to confuse, which helps beside commands.
- JetBrains Mono is for commands, code, and the terminal.
  It also supplies the arrows, check marks, and crosses that the other two fonts lack.
- Let size and weight build the hierarchy.
  Do not add an uppercase label above a heading.

## Logo

- The logo is a yellow container drawn in the yard's projection.
  One line forms the ribs of its side and folds like a brain, for the two halves of the name.
- It is the one yellow thing that is not a next step or a current place.
- `Brand.tsx` and `docs/assets/containerbrainer.svg` hold the same drawing; keep them the same.
- `frontend/public/favicon.svg` is a simpler version with fewer, bolder folds, so it stays clear at 16 pixels.

## Depth, controls, and motion

- Light comes from above: a thin highlight on top, a solid lower edge, and a shadow that falls straight down.
- Buttons are keys with a solid lower edge, and they move down when pressed.
  One yellow button per view marks the next step; text buttons are underlined.
- Corners are 2 to 4 pixels.
- Motion shows where something came from, takes under half a second, and stops under reduced motion.
  Only the crane, spinners, and live states loop.
- Do not animate the contents of a closed `details` element; the animation never finishes, and the accessibility suite waits for it.

## Figures

Teaching figures use the same materials: squared boxes with a solid lower edge, tinted regions, and terminals that stay dark in both themes.
Blue marks the focus, and green, amber, and red mean good, caution, and bad.
Build drawings from `frontend/src/figures/kit.tsx` so they follow the system.

## Bars made of the real thing

A bar in this interface is always a count, never an estimate.
`LoadBar` has one block per activity.
The exam bar has one block per task, as wide as its points, and fills with the points earned.

## Before you finish a change

Look at real screenshots in both themes at 1440, 900, and 420 pixels.
Check the overview, a lesson before and after Prepare, a passed and a failed check, and an exam before, during, and after its timer.
Then run the accessibility and terminal layout suites in the [maintenance guide](maintenance.md#installed-browser-checks).
