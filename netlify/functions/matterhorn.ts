/**
 * The Matterhorn moving, a few minutes ago: ten minutes of its real sway,
 * from a seismometer at 3463 m on the Hörnli ridge.
 * How to use it, and what to do offline, is in docs/matterhorn-signal.md.
 */

const API = "https://eida.ethz.ch/fdsnws/dataselect/1/query";
const STATION = { network: "1I", station: "MH36", location: "A" };
/**
 * The station's metadata also claims half this. Only this value makes the slow
 * ocean rumble as large here as at the permanent stations nearby.
 */
const COUNTS_PER_METRE_PER_SECOND = 6.4e8;

/** Raw samples are averaged into bins of a tenth of a second. */
const BINS = 10;
const RATE = 5;
/** ETH publishes in batches about six minutes apart, so ten always overlap the next. */
const SECONDS = 600;
/** Read on both sides of the result, so filtering can't bend its ends. */
const MARGIN = 30;
/** Where the ridge moves about twice as much as the ground around the mountain. */
const BAND = [0.3, 0.8];
/** Fading the band's edges stops them ringing, so overlapping windows agree. */
const FADE = 0.08;

type Bins = Map<number, { sum: number; count: number }>;
interface Complex {
  re: number;
  im: number;
}

/** How many differences a word holds, and how many bits each takes. */
function layout(word: number, code: number, version: 1 | 2) {
  if (code === 0) return [0, 0];
  if (code === 1) return [4, 8];
  if (version === 1) return code === 2 ? [2, 16] : [1, 32];
  const packed = code === 2 ? [null, [1, 30], [2, 15], [3, 10]] : [[5, 6], [6, 5], [7, 4]];
  const found = packed[word >>> 30];
  if (!found) throw new Error("record is garbled");
  return found;
}

/** Steim compression: a first sample, then differences packed into 64-byte frames. */
function steim(data: DataView, count: number, version: 1 | 2) {
  const differences: number[] = [];
  for (let frame = 0; frame + 64 <= data.byteLength; frame += 64) {
    const codes = data.getUint32(frame);
    // The very first frame opens with the first and last sample.
    for (let i = frame === 0 ? 3 : 1; i < 16; i++) {
      const word = data.getInt32(frame + i * 4);
      const [size, bits] = layout(word, (codes >>> (30 - i * 2)) & 3, version);
      for (let left = size; left > 0; left--) differences.push((word << (32 - bits * left)) >> (32 - bits));
    }
  }
  const samples = [data.getInt32(4)];
  for (let i = 1; i < count; i++) samples.push(samples[i - 1] + differences[i]);
  if (samples[count - 1] !== data.getInt32(8)) throw new Error("record is garbled");
  return samples;
}

/** Reads miniSEED 2 records into bins of time, per channel. */
function readRecords(buffer: ArrayBuffer) {
  const channels: Record<string, Bins> = { EHE: new Map(), EHN: new Map() };
  let offset = 0;
  while (offset + 64 <= buffer.byteLength) {
    const view = new DataView(buffer, offset);
    const channel = String.fromCharCode(...new Uint8Array(buffer, offset + 15, 3));
    const start =
      Date.UTC(view.getUint16(20), 0, view.getUint16(22), view.getUint8(24), view.getUint8(25), view.getUint8(26)) +
      view.getUint16(28) / 10;
    const count = view.getUint16(30);
    // Two factors that multiply, or divide when negative.
    const rate = [view.getInt16(32), view.getInt16(34)].reduce((r, f) => (f < 0 ? r / -f : r * f), 1);
    const body = view.getUint16(44);

    const format = view.getUint16(46);
    const encoding = view.getUint8(format + 4);
    const length = 2 ** view.getUint8(format + 6);
    if (view.getUint16(format) !== 1000 || (encoding !== 10 && encoding !== 11) || rate < BINS) {
      throw new Error("the station changed its format");
    }

    const bins = channels[channel];
    if (bins && count) {
      const data = new DataView(buffer, offset + body, length - body);
      // Live records use version 1; the archive repacks them as version 2 within a day.
      steim(data, count, encoding === 10 ? 1 : 2).forEach((value, i) => {
        const index = Math.floor(((start + (i * 1000) / rate) * BINS) / 1000);
        const bin = bins.get(index) ?? { sum: 0, count: 0 };
        bin.sum += value;
        bin.count++;
        bins.set(index, bin);
      });
    }
    offset += length;
  }
  return channels;
}

const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
const times = (a: Complex, b: Complex): Complex => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const over = (a: Complex, b: Complex): Complex => {
  const size = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / size, im: (a.im * b.re - a.re * b.im) / size };
};

/**
 * What to multiply a reading by to undo the seismometer, which goes deaf below
 * 1 Hz, and turn speed into position. Poles and zeros from the station's own metadata.
 */
function correction(hertz: number): Complex {
  const w = 2 * Math.PI * hertz;
  const sensor = over(
    { re: 0, im: -(w ** 3) },
    times({ re: 39.498 - w * w, im: 8.888 * w }, { re: 1.083, im: w }),
  );
  return over({ re: 1 / COUNTS_PER_METRE_PER_SECOND, im: 0 }, times(sensor, { re: 0, im: w }));
}

/** Position in nanometres, rebuilt from only the frequencies in the band. */
function sway(bins: Bins, from: number) {
  const length = (SECONDS + 2 * MARGIN) * BINS;
  const input = Array.from({ length }, (_, i) => {
    const bin = bins.get(from + i);
    if (!bin) throw new Error("gap in the recording");
    return bin.sum / bin.count;
  });
  const mean = input.reduce((sum, v) => sum + v, 0) / length;
  const tapered = input.map((v, i) => (v - mean) * ease(Math.min(i, length - 1 - i) / (20 * BINS)));

  const output = new Float64Array(SECONDS * RATE);
  const seconds = length / BINS;
  for (let k = Math.ceil(BAND[0] * seconds); k <= BAND[1] * seconds; k++) {
    const hertz = k / seconds;
    const gain = ease((hertz - BAND[0]) / FADE) * ease((BAND[1] - hertz) / FADE);
    const turn = (2 * Math.PI * k) / length;
    const wave = { re: 0, im: 0 };
    tapered.forEach((v, i) => {
      wave.re += v * Math.cos(turn * i);
      wave.im -= v * Math.sin(turn * i);
    });
    const { re, im } = times(wave, correction(hertz));
    for (let i = 0; i < output.length; i++) {
      const at = turn * (MARGIN * BINS + (i * BINS) / RATE);
      output[i] += ((2 * gain) / length) * (re * Math.cos(at) - im * Math.sin(at));
    }
  }
  return Array.from(output, (metres) => Math.round(metres * 1e10) / 10);
}

async function record() {
  const query = new URLSearchParams({
    ...STATION,
    channel: "EHE,EHN",
    starttime: new Date(Date.now() - 22 * 60_000).toISOString().slice(0, 19),
  });
  const response = await fetch(`${API}?${query}`, { signal: AbortSignal.timeout(8000) });
  // 204 is how the archive says the station is silent.
  if (response.status !== 200) throw new Error(`station silent: ${response.status}`);

  const { EHE, EHN } = readRecords(await response.arrayBuffer());
  if (!EHE.size || !EHN.size) throw new Error("a direction is missing");
  // The newest bin is still filling up. End on a whole second both directions reach.
  const last = Math.min(Math.max(...EHE.keys()), Math.max(...EHN.keys()));
  const from = Math.floor(last / BINS) * BINS - (SECONDS + 2 * MARGIN) * BINS;
  return {
    at: new Date(((from + MARGIN * BINS) / BINS) * 1000).toISOString(),
    rate: RATE,
    east: sway(EHE, from),
    north: sway(EHN, from),
  };
}

export default async () => {
  const sway = await record().catch((error) => {
    console.error(error);
    return null;
  });
  return Response.json(
    { sway },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=30",
        "Netlify-CDN-Cache-Control": "public, durable, max-age=60",
      },
    },
  );
};

export const config = { path: "/api/matterhorn", method: "GET" };
