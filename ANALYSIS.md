# Analysis of the original Dynamo Centrifuge

## What was already good
- **A neat physics idea:** ore settles at a radius that depends on density × spin², so spin speed sorts ore into rings.
- **Atmosphere:** darkness with a lamp cone, a rotating copper coil.
- **Already had a short 3-level story** (Mara, Pip, V.O.L.T.Z.) and clean single-loop code.

## Why it felt hard and confusing
1. **Five actions at once, two of them held:** *hold* Space to keep the drum spinning (spin decays the moment you let go), *hold* Shift to brace (which also stops you spinning), aim with the mouse, press F to latch, press S to brake.
2. **The spin gauge was confusing:** a fill bar plus a green zone, with nothing telling you whether to go up or down.
3. **You couldn't tell which ore was ready:** ores look the same whether or not they sit in their correct ring.
4. **The story used emoji portraits** (👷 🤖 🧠) in a plain dialogue box.
5. **Only 3 levels.**

## What the remake changes
| Problem | Fix |
|---|---|
| Hold-to-spin juggling | **Set-and-forget throttle:** ↑ ↓, scroll, or click the gauge. Spikes knock it back, and it recovers by itself. |
| Hold-to-brace | **Tap Shift** during the alarm window. |
| Unclear gauge | A green band, a throttle arrow, and plain words: "SPIN UP ↑" / "IN THE GREEN" / "TOO FAST ↓". |
| Which ore is ready? | **Ready ores glow and pulse,** while unready ones are grey with a coloured outline. |
| Emoji dialogue | **Cinematic scenes:** trailer cards, rim-lit silhouettes, a rainy city skyline, an AI waveform, red alarm sweeps, film subtitles, letterbox, grain. |
| 3 levels | **5 chapters, one new idea each,** with ore arriving in waves so the hazards actually come into play. |
| Bug found during the remake | Slag spun at the same speed as ore, so a slag piece next to an ore could block it forever. It now drifts at its own speed. |
