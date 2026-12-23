# How the site moves

Everything runs on one critically damped spring (`spring` in `site/body.js`). It never bounces, and it keeps its speed when you change your mind. Durations are the time to 99%.

## Opening a page

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Title | Lead | 0ms | 730ms | leaves along its own contour, straightens, grows | leads |
| Lines of a note | Lead | 0ms, then 30ms apart | 730ms | off the ring, each finds its height before it comes across | overlap in reading order, so no line passes another |
| Star and rings | Support | 0ms | 880ms | move aside, dim under the text | together with the title, slower because heavier |
| Date | Decoration | 40ms | 510ms | fades in place | together with the title |
| Lines | Support | 70ms | 630ms each | unbend from their contour's curve | overlap; 32ms apart, each gap 13% shorter, all started by 320ms |
| Source lines | Support | 70ms | 630ms each | leave the star whole, one row at a time; from the 16th on they fade in on the way | same wave |
| Ring that was opened | Decoration | with its lines | 510ms | goes dark where the text left | together with each line |

On a phone the rings are gone before the first line comes (260 to 380ms, later for a title that has further to go), and the date comes after the title has passed (450ms). The star is hidden by then, so the source arrives like any other text. On closing, the title waits 70ms for the text it would cross.

## Everything else

| Moment | Lead | Duration | Rest |
| --- | --- | --- | --- |
| Closing | title goes home on the same path | 570ms | text goes dark where it is, all at once, 240ms; the star returns in 730ms |
| One text to another | the new title | 730ms, 80ms after the click | the old text goes dark in 240ms; the star stays |
| Pointing at a ring | its light and weight | 275ms in, 600ms out | the ring opens by 4px, its outer neighbours by 8px, the rest dims by 16% |
| Pressing | the ring dips by 3px | 190ms | "← back" shrinks to 97% |
| Falling (scroll) | the camera | follows within 440ms | passed rings open up and dim |
| Reading (scroll) | the page, untouched | | new lines settle in 330ms; the unread text moves up its ring with the scroll |
| Email copied | its letters turn into "copy!" | 28ms apart | |
| Keyboard | the page is just there | 170ms fade, 190ms star | nothing travels |
| Reduced motion | the page is just there | 170ms fade | nothing travels or sways |

## What doesn't move, and why

- Date: it fades. It isn't the thing to look at.
- Leaving text: you have already decided to go, so it doesn't play its entrance backwards.
- Anything started from the keyboard: it is repeated too often to be watched.
- The star between two texts: it is already where it belongs.
- What is under the pointer: rings are looked up where they rest, so opening one never changes the target.

## Feel check

- Opening, 150 to 300ms: the title should pull the lines, not run away from them.
- Closing, 100 to 200ms: the text should be gone before the rings reach it.
- Source, 200 to 400ms: rows should read as peeling off the star, not falling out of it.
- Open, close and open something else within half a second: nothing should jump.
