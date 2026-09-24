# CLATTER

A 16-step drum machine that lives in the browser. Four synthesized voices,
pattern storage, swing, and a little beige plastic chassis that pretends it
came in a blister pack in 1997.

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

Open `index.html` directly, or:

```bash
npx serve .
```

No build step.

## Shortcuts

| Key | Action |
|-----|--------|
| `Space` | play / stop |
| `1`–`4` | select track |
| `Q`–`M` (top row) | toggle steps 1–8 |
| `1`–`8` (numpad style, second row in help) | see on-device legend |
| `←` `→` | tempo −/+ |
| `A` / `S` | pattern slot prev / next |

## Layout

```
index.html      chassis + panel markup
styles.css      plastic, bevels, LCD, silkscreen
src/audio.js    voice synthesis + master bus
src/sequencer.js  lookahead clock, step dispatch
src/patterns.js load/save pattern slots
src/ui.js       grid, transport, knobs, keys
```

## License

MIT
