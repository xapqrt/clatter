# CLATTER

A 16-step drum machine that lives in the browser. Four synthesized voices,
pattern storage, swing, and a little beige plastic chassis that pretends it
came in a blister pack in 1997.

![CLATTER running](demo.gif)

## Why it looks like this

Deliberately not a dark neon “AI music tool.” The reference is cheap
consumer electronics: warm gray desk, ABS plastic body with hard bevels,
a sickly LCD strip, one red record-style button, all-caps silkscreen
labels. If it feels a little ugly and too literal, that’s the point.

## Voices

Everything is synthesized with the Web Audio API at runtime — zero audio
files fetched.

| Track | Synthesis sketch |
|-------|------------------|
| KICK  | pitch-swept sine + short noise click |
| SNARE | bandpassed noise + triangle body |
| HAT   | highpassed noise, short decay, choke group |
| CLAP  | three staggered noise bursts + tail |

## Sequencer

- 16 steps, 4 tracks
- Lookahead scheduler (~25ms interval, 100ms horizon) so the grid stays
  visual while audio stays sample-accurate
- Tempo 60–180 BPM, swing 0–60% on off-steps
- Patterns live in `localStorage` under `clatter.patterns`

## Run it

ES modules need a real origin — `file://` will refuse them. Serve the folder:

```bash
npx --yes serve .
# or
python3 -m http.server 4173
```

Then open the printed URL. No build step.

## Tests

```bash
node --test tests/*.test.mjs
```

## Shortcuts

| Key | Action |
|-----|--------|
| `Space` | play / stop |
| `1`–`4` | select track |
| `A` `S` `D` `F` `G` `H` `J` `K` | toggle steps 1–8 on selected track |
| `Z` `X` `C` `V` `B` `N` `M` `,` | toggle steps 9–16 |
| `Q` `W` `E` `R` | pattern slot A–D |
| `←` `→` | tempo −/+ |
| `↑` `↓` | swing −/+ |

With **REC** armed while playing, step keys stamp the *current playhead
step* (live overdub) instead of a fixed column.

## Layout

```
index.html       chassis + panel markup
styles.css       plastic, bevels, LCD, silkscreen
src/audio.js     voice synthesis + master bus
src/sequencer.js lookahead clock, step dispatch, swing
src/patterns.js  load/save pattern slots
src/ui.js        grid, transport, knobs, keys
tests/           node:test smoke for pure logic
```

## License

MIT
