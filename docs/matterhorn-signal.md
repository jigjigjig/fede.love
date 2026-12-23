# The Matterhorn as a signal

The mountain never stands still. A seismometer at 3463 m on its Hörnli ridge (`1I.MH36`, Matterhorn Cryosphere Observatory, served by ETH Zurich) records it. Tested 22 December 2026.

`GET https://fede.love/api/matterhorn`, open to any origin:

```
{ "sway": { "at": "2026-12-22T18:04:09.000Z", "rate": 5, "east": [-10.1, -2.7, …], "north": […] } }
```

- `at` is when the first sample was recorded. There are 3000 samples, 5 a second, so ten minutes.
- `east` and `north` are the ridge's position in nanometres. Together they draw its path from above.
- It passes through the middle about 0.8 times a second, so one sway takes about 2.4 seconds.
- A typical reading is 20 to 25 nm, and a typical peak in ten minutes is 85. Of 14 windows across the past year, the calmest peaked at 46 and the strongest at 136. Scale by a fixed number, not by each window's peak, or a calm day looks like a stormy one.
- `sway` is `null` when the station is silent or its recording has a gap.

## Playing it

ETH publishes in batches about six minutes apart. Play it nine minutes behind real time and there is always data: every visitor sees the same moment, and a refetch every few minutes joins without a jump.

```js
const DELAY = 9 * 60 * 1000;

function position({ at, rate, east, north }, now = Date.now()) {
  const t = ((now - DELAY - Date.parse(at)) / 1000) * rate;
  const i = Math.floor(t);
  if (i < 1 || i > east.length - 3) return null; // refetch
  const f = t - i;
  const read = (s) => // a smooth curve through the samples
    s[i] + (f / 2) * (s[i + 1] - s[i - 1] + f * (2 * s[i - 1] - 5 * s[i] + 4 * s[i + 1] - s[i + 2] + f * (3 * (s[i] - s[i + 1]) + s[i + 2] - s[i - 1])));
  return [read(east), read(north)];
}
```

## Without a network

Unlike the tide, this can't be computed. `docs/matterhorn-minute.json` is a real, typical minute in the same format, cut where the end meets the start so it can loop. Put it in the page as the fallback.

## What it really shows

- The ground is mostly rocked by ocean waves, far away. The ridge moves about twice as much as the permanent stations nearby, Mattmark and Embd. That is the mountain's part.
- The famous 0.42 Hz sway was measured at the summit. It does not stand out as a separate peak at this station.
- Only 0.3 to 0.8 Hz is kept. Slower movement is ocean rumble the whole region shares; faster is people, ice and rockfall.
- The amplitude is approximate. The station's metadata disagrees with itself by a factor of two; the function uses the value that agrees with the stations nearby.

## Reliability

- The station was silent for about ten weeks in early 2025. Since then, 2 of about 130 spot checks were missing.
- The higher station, `MH48` at 4003 m, moves about twice as much again, but it has been silent for the past few days.
- The recordings are marked open. I found no licence, so ask ETH before launch, and credit [10.12686/sed/networks/1i](https://doi.org/10.12686/sed/networks/1i).
