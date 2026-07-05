# SYSTEM.md — PipeCalc

## 1. Purpose

PipeCalc is a web application for pipefitters that computes the angles, lengths,
offsets, and cut/mark measurements needed to fabricate pipe runs by hand or in
a shop. It replaces the paper "pipefitter's math book" and pocket calculator
workflow with a fast, accurate, on-the-job tool.

**Primary user:** a working pipefitter or foreman on a job site or in a shop,
often on a phone or tablet, sometimes with gloves on and poor signal. Speed,
big touch targets, and offline reliability matter more than visual polish.

## 2. Domain glossary

These terms are used throughout the codebase and UI — keep names consistent.

| Term | Meaning |
|---|---|
| **NPS** | Nominal Pipe Size (e.g. 2", 4", 6") — not the actual OD |
| **Schedule (SCH)** | Wall thickness class (SCH 5, 10, 40, 80, 160, XXS...) |
| **OD / ID** | Outside / inside diameter, derived from NPS + Schedule |
| **Offset** | Perpendicular distance between two parallel pipe centerlines |
| **Travel** | The length of pipe on the diagonal/angled run connecting an offset |
| **Run** | The horizontal (or in-line) distance covered by the travel |
| **Rolling offset** | An offset that combines a vertical AND horizontal shift (3D) |
| **True offset** | The single resultant offset of a rolling offset: `sqrt(V² + H²)` |
| **Rolling angle** | Orientation angle of the true offset plane: `atan(H / V)` |
| **Gain** | Amount of pipe "saved" at a fitting vs. measuring to the fitting's face |
| **Take-off / shrink** | Distance to subtract from center-to-center measurements at a bend |
| **Center-to-end (C-E)** | Measurement from a fitting's center to a pipe end |
| **Advance / setback** | Distance a fitting throws the centerline forward before the bend |
| **Miter (segmented) bend** | An angled bend built from multiple straight cuts on a pipe |
| **Saddle / lateral take-off** | Branch pipe cut profile where it meets a run at an angle |
| **Constant (multiplier)** | Trig constant per angle used for quick offset math (csc/cot tables) |

## 3. Core calculation modules

Each module below is a pure, testable calculation unit. Formulas must be
implemented exactly and cited with a comment linking the formula used —
this app has zero tolerance for silently "close enough" math.

### 3.1 Simple offset
Given offset distance `O` and fitting angle `θ`:
- `Travel = O / sin(θ)`
- `Run = O / tan(θ)`
- Provide quick-reference constants for standard angles: 22.5°, 30°, 45°, 60°, 90°.

### 3.2 Rolling offset
Given vertical rise `V` and horizontal shift `H`:
- `True Offset = sqrt(V² + H²)`
- `Rolling angle = atan(H / V)`
- Then feed `True Offset` into 3.1 to get Travel/Run for the chosen fitting angle.
- Output must show the intermediate true offset and rolling angle, not just the
  final numbers — the fitter marks the pipe using the rolling angle.

### 3.3 Segmented (miter) bends
Given total desired bend angle `θ_total` and number of cuts `n`:
- Angle per cut = `θ_total / (2n)`
- Must warn the user if `n` is too low for the pipe's OD/schedule (risk of
  excessive gap/stress at the joint) — flag but do not block.

### 3.4 Take-off / gain
Given fitting type (elbow angle) and NPS/Schedule:
- Look up standard take-off (or gain) values from the fitting dimension table
  (module 4.2), or allow manual override for non-standard fittings.
- `Center-to-end = Center-to-center − Take-off` (per fitting side).

### 3.5 Saddle / lateral take-off
Given branch NPS, run NPS, and the branch angle:
- Produce the branch pipe's end-cut profile as a set of points around the
  circumference (for marking/cutting), not just a single length.
- This is the most geometrically complex module — treat the branch as an
  ellipse-on-cylinder intersection problem, computed at N points around the
  circumference (default N = 24, configurable).

### 3.6 Unit & precision handling
- Support both imperial (ft-in-fraction, e.g. `12' 6-3/8"`) and metric (mm) input/output.
- Internally store all lengths in a single base unit (millimeters, float) and
  convert only at the input/output boundary — never do math in mixed units.
- Fractional imperial output should round to the nearest 1/16" by default
  (configurable to 1/8", 1/32").
- Angles: degrees, decimal to 2 places minimum internally; do not round before
  the final display step.

## 4. Data

### 4.1 Pipe schedule table
NPS × Schedule → OD, ID, wall thickness. Ship as static reference data
(JSON), sourced from ASME B36.10M / B36.19M. Must be versioned and cite the
standard/edition in the data file header.

### 4.2 Fitting dimension table
Fitting type (90° LR/SR elbow, 45° elbow, tee, etc.) × NPS → center-to-end,
take-off/gain values, per common manufacturer standards (e.g. ANSI B16.9).

### 4.3 Materials
Material → density (for weight calcs), used in future spool/weight reporting.
Carbon steel, stainless (304/316), copper, PVC/CPVC as an initial set.

## 5. Isometric-style output

For a completed pipe run (sequence of fittings/offsets/lengths), the app
generates a simplified isometric line drawing (SVG) showing:
- Each straight run labeled with its length
- Each fitting labeled with angle/type
- Overall bounding dimensions

This is a schematic aid, not a CAD-accurate isometric — it exists to let the
fitter sanity-check the run and to print a basic spool reference sheet.

## 6. Non-functional requirements

- **Offline-first**: all calculations run client-side; no network dependency
  for core math. A service worker / PWA install is in scope.
- **Accuracy over convenience**: never silently round intermediate values;
  always show the formula/inputs used alongside the result so a fitter can
  hand-check it.
- **Big touch targets, minimal typing**: numeric keypads, angle pickers,
  fraction pickers rather than free-text where possible.
- **Auditability**: every calculation result should be exportable/printable
  with the inputs and formula shown, not just the final number.

## 7. Out of scope (for now)

- Full 3D CAD / true isometric drawing with dimensioned views.
- Stress/structural engineering calculations.
- Multi-user accounts, cloud sync (may become a v2 feature).

## 8. Roadmap (rough)

1. Core calculators: simple offset, rolling offset, segmented bends, take-off.
2. Pipe schedule + fitting dimension reference lookups.
3. Saddle/lateral take-off calculator.
4. Isometric-style SVG export + printable job sheet.
5. Saved jobs / history (local storage first, sync later).
