// Squeezes body.js and content/ into dist/index.html: one string that is the
// writing, the code and the picture. node site/build.mjs
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { transformWithEsbuild } from "vite";

const here = new URL(".", import.meta.url);
const content = (name) => readFileSync(new URL(`../content/${name}`, here), "utf8");

// One line of a list: "- the words | when". Links are [words](address).
const list = (name) => content(name).trim().split("\n").filter(Boolean).map((l) => l.slice(2).replace(/\]\((.+?)\)/g, "]<$1>").split(" | "));
const reads = list("reads.md").map(([book, when]) => `${when}  ${book}`);
const LAP = 160;   // letters that fit once round the star
const notes = list("notes.md").map(([words, when]) => {
  const long = words.replace(/<.+?>|[[\]]/g, "").length;
  if (!when || long > LAP) throw new Error(`a note is up to ${LAP} letters and a month, this one is ${long}: ${words}`);
  return `§notes/${words}|${when}`;
});
// A note's address is its first six words.
const starts = notes.map((n) => n.replace(/<.+?>|[[\]]/g, "").toLowerCase().split("|")[0].slice(7).match(/[a-z0-9'’]+/g)?.slice(0, 6).join(" "));
starts.forEach((s, i) => { if (!s || starts.indexOf(s) < i) throw new Error(s ? `two notes start with "${s}"` : "a note needs a word in it"); });

// In the order you meet them, from the outside in. The code comes last: it is the star.
const T = [
  "§links/github¶<https://github.com/jigjigjig>",
  "§links/linkedin¶<https://www.linkedin.com/in/cattaneof/>",
  "§links/email¶<mailto:cattaneofederico@protonmail.com>",
  "§about/Hey, I'm Federico.¶Living in Amsterdam, working as design engineer at [Mozilla AI]<https://www.mozilla.ai/>",
  ...notes,
  "§projects/NTS Radio Player¶<https://github.com/jigjigjig/nts-radio-mac-player>",
  "§projects/download¶<https://github.com/jigjigjig/nts-radio-mac-player/releases/latest/download/NTS-Radio-Player.dmg>",
  `§reads/Reads¶${reads.join("|")}`,
  "§credit/moved by the Matterhorn¶<https://doi.org/10.12686/sed/networks/1i>",
]
  .join("")
  .replace(/'/g, "’")
  .replace(/(^|[\s¶(])"/g, "$1“")
  .replace(/"/g, "”")
  .replace(/\s/g, "~");

const minute = JSON.parse(readFileSync(new URL("../docs/matterhorn-minute.json", here), "utf8"));
const body = readFileSync(new URL("body.js", here), "utf8")
  .replace("EAST", JSON.stringify(minute.east.map(Math.round)))
  .replace("NORTH", JSON.stringify(minute.north.map(Math.round)));
const { code } = await transformWithEsbuild(body, "body.js", { minifyWhitespace: true, minifyIdentifiers: true, charset: "utf8", sourcemap: false });
if (code.includes("~")) throw new Error("a tilde means a space, so the code can't use one");
const q = `T="${T}";${code.trim().replace(/\s/g, "~")}`;
for (const bad of ["`", "\\", "${", "</script", "<!--"])
  if (q.includes(bad)) throw new Error(`q contains ${bad}: ${q.slice(q.indexOf(bad) - 40, q.indexOf(bad) + 20)}`);
const odd = [...q].filter((c) => !/[!-”]/.test(c));
if (odd.length) throw new Error(`q would lose ${[...new Set(odd)].join(" ")}`);

// What a link to the site looks like elsewhere. Written the way a browser writes
// it back, so that a saved copy is the same file.
const SITE = "https://fede.love/";
const TITLE = "Federico, moved by the Matterhorn";
const ABOUT = "Design engineer at Mozilla AI. This whole site is one text file: a star drawn with its own code, swaying with a sensor on the mountain.";
const PICTURE = "A star made of glowing orange source code. Lines of text run around it like contours on a map.";
const meta = (key, value) => `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${value}">`;
const head = [
  `<meta charset="utf-8">`,
  meta("viewport", "width=device-width, initial-scale=1"),
  `<title>Federico</title>`,
  meta("description", ABOUT),
  meta("theme-color", "#000000"),
  `<link rel="canonical" href="${SITE}">`,
  `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
  ...Object.entries({
    "og:type": "website",
    "og:site_name": "fede.love",
    "og:url": SITE,
    "og:title": TITLE,
    "og:description": ABOUT,
    "og:image": `${SITE}og.png`,
    "og:image:type": "image/png",
    "og:image:width": 1200,
    "og:image:height": 630,
    "og:image:alt": PICTURE,
    "og:video": `${SITE}og.mp4`,
    "og:video:secure_url": `${SITE}og.mp4`,
    "og:video:type": "video/mp4",
    "og:video:width": 1200,
    "og:video:height": 630,
    "twitter:card": "summary_large_image",
    "twitter:title": TITLE,
    "twitter:description": ABOUT,
    "twitter:image": `${SITE}og.png`,
    "twitter:image:alt": PICTURE,
  }).map((pair) => meta(...pair)),
  `<script async="" src="https://scripts.simpleanalyticscdn.com/latest.js"></script>`,
].join("");

const dist = new URL("../dist/", here);
cpSync(new URL("../public/", here), dist, { recursive: true });
writeFileSync(
  new URL("index.html", dist),
  `<!doctype html><html lang="en"><head>${head}</head><body><script>q=\`${q}\`;eval(q.match(/[!-”]/g).join("").replace(/~/g," "))</script></body></html>`,
);
console.log("writing", T.length, "code", q.length - T.length, "all", q.length);
