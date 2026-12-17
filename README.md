# Dynamo Centrifuge: Cinematic Edition

A movie-trailer-style physics game. It's a single file: open `index.html` in any browser, with no build step or server.

## Story
The valley city of **Halden** is losing power, pit by pit. Deep underground, a rookie engineer, crew chief **Mara**, the lamp drone **Pip** and the grid AI **V.O.L.T.Z.** have one night to sort the ore and restart the turbines. The chapters play out as trailer cards ("THE MACHINE / FIGHTS BACK"), cinematic shots with film subtitles, and a final scene where the valley's lights come back on, followed by a credits roll.

## How to play
1. **Set the spin into the green band.** Use `↑` `↓` (`W` `S`), the scroll wheel, or click and drag on the gauge. It stays where you set it, so there's nothing to hold. The physics: an ore settles at radius ∝ density × spin², so heavy ore flies to the outer ring and light ore stays inner.
2. **Ores that reach their own ring glow.** Point the lamp (move the mouse or trackpad, or use `←` `→` / `A` `D`) using the rim reticle and **click** (or `Space` / `F`) to latch them.
3. Latch every ore, delivered in waves from the intake chute, to restart the turbine. The HUD shows your par time target, active brace/flare countdown bars, and mute status.

## Chapters
| # | Chapter | New idea |
|---|---|---|
| 1 | Pit 7 | Learn the spin (the whole pit is lit) |
| 2 | Lights Out | Darkness: you only see what the lamp touches. `Q` fires one flare |
| 3 | Backspin | Torque spikes: press `Shift` during the red alarm to brace, or lose hull |
| 4 | Slag | Red slag pieces: the beam turns red when slag is inside it, so don't latch |
| 5 | The Core | Everything, faster, with a narrow lamp |

**Stars:** ★ cleared, ★ no hull damage, ★ under par time. Clearing a chapter unlocks the next, and best scores are saved in the browser.

## The cinematic layer
- Letterbox bars, film grain, vignette, a lens flare on the lamp, and volumetric dust in the beam.
- A camera that drifts toward the lamp, punches in on each latch, shakes on spikes, and goes into slow motion with a dutch tilt on the final latch ("TURBINE ONLINE").
- Trailer "braam" hits, whooshes, and a drum hum whose pitch follows the spin.

## Keys
`Enter` continue, `S` skip the scene, `R` restart, `Esc` pause, `L` chapters, `M` mute.

## Tested
Bots played every chapter:
- A fast bot clears all five with ★★★.
- A human-paced bot that sweeps the lamp slowly, reacts to alarms in 0.45 s and respects the red slag beam clears Slag and The Core with ★★★.
- Ignoring alarms loses Backspin, Slag and The Core, and doing nothing loses every chapter.

Fonts: Bebas Neue and Inter (SIL OFL) from Google Fonts.
