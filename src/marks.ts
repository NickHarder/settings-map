/**
 * Draws the marks: beside each setting a page shows, one small label naming the more private
 * choice. Each is in a closed shadow root with a ground of its own, so the page can't restyle it or
 * read it. A mark takes no clicks: pressing it presses what is under it, as if it weren't there.
 */
import { MARK_TAG, type Reading } from "./settings-reader.ts";

/** The mark's look, in the family's tokens, with a hairline that shows on dark pages. */
const MARK_STYLE = new CSSStyleSheet();
// A shared sheet, not a style element: a page's own content policy can refuse the latter.
MARK_STYLE.replaceSync(`
:host { all: initial; display: inline-block !important; vertical-align: middle;
  pointer-events: none !important; }
.mark { display: inline-block; box-sizing: border-box; margin: 2px 8px; padding: 2px 9px; border-radius: 999px;
  border: 1px solid #eec3a2; font: 600 12px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
  letter-spacing: 0; text-align: left; white-space: normal; color: #1f2430; background: #f5f1e8; }
/* As wide as before, or a mark moved left could fit on the line above and jump back up. */
.mark.at-line-start { margin: 2px 16px 2px 0; }
.mark.less-private { color: #fff; background: #5f3a2b; }
@media (forced-colors: active) { .mark { border-color: CanvasText; } }
@media print { :host { display: none !important; } }
`);

/** How many times one mark is put back after the page takes it away, before giving up on it. */
const MOST_REDRAWS = 20;

/** Say what a mark says. */
export function markWords(reading: Reading): string {
  if (reading.state === "private") {
    return "✓ Private choice";
  }
  return reading.isOnAnswer ? "Private choice" : `Private choice: ${reading.choiceWords}`;
}

/** A mark on the page. */
interface Mark {
  readonly host: HTMLElement;
  readonly label: HTMLElement;
  /** Whether the mark is still where it was put. */
  isInPlace: () => boolean;
}

/** How far up from a mark a part of the page that cuts it off is looked for. */
const CLIP_LEVELS = 4;

/** By how many pixels a mark can stick out of a part that cuts it off and still be whole. */
const CLIP_SLACK_PIXELS = 2;

/** The outermost part of the page near a mark that cuts some of it off, or null. */
function clipOf(host: Element): Element | null {
  const mark = host.getBoundingClientRect();
  let clip: Element | null = null;
  let part = host.parentElement;
  for (let level = 0; level < CLIP_LEVELS && part !== null; level += 1) {
    const box = part.getBoundingClientRect();
    const isCut =
      mark.right > box.right + CLIP_SLACK_PIXELS || mark.bottom > box.bottom + CLIP_SLACK_PIXELS;
    if (isCut && getComputedStyle(part).overflow !== "visible") {
      clip = part;
    }
    part = part.parentElement;
  }
  return clip;
}

/** Say whether a mark has wrapped to the start of a line, under the words it follows. */
function isAtLineStart({ host }: Mark): boolean {
  const before = document.createRange();
  if (host.previousSibling === null) {
    return false;
  }
  before.setStartBefore(host.parentElement?.firstChild ?? host);
  before.setEndBefore(host);
  const words = before.getBoundingClientRect();
  const mark = host.getBoundingClientRect();
  return words.width > 0 && mark.left <= words.left + 1 && mark.bottom > words.bottom;
}

/** Put a mark after an element. */
function putAfter(mark: Mark, element: Element): void {
  element.after(mark.host);
  mark.isInPlace = () => mark.host.previousElementSibling === element;
}

/** Make a mark, not yet on the page. */
function newMark(): Mark {
  const host = document.createElement(MARK_TAG);
  const label = document.createElement("span");
  label.lang = "en";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.adoptedStyleSheets = [MARK_STYLE];
  shadow.append(label);
  return { host, label, isInPlace: () => false };
}

/** The marks of one page. */
export class Marks {
  readonly #marks = new Map<Element, Mark>();
  readonly #redraws = new WeakMap<Element, number>();

  /** Draw a mark for each reading, leaving those already right alone, and take away the rest. */
  show(readings: readonly Reading[]): void {
    const anchors = new Set(readings.map(({ anchor }) => anchor));
    for (const [anchor, { host }] of this.#marks) {
      if (!anchors.has(anchor)) {
        host.remove();
        this.#marks.delete(anchor);
      }
    }
    // Every mark is put on the page before any is measured, so the page is laid out once.
    const placed = readings.flatMap((reading) => this.#showOne(reading) ?? []);
    const cut = placed.map((mark) => ({ mark, clip: clipOf(mark.host) }));
    for (const { mark, clip } of cut) {
      // A name kept to one line would hide its mark: it goes after the name instead.
      if (clip !== null) {
        putAfter(mark, clip);
      }
    }
    // Measured together, then changed together, so the page is laid out once more at most.
    const starts = [...this.#marks.values()].map((mark) => ({
      mark,
      isAtStart: isAtLineStart(mark),
    }));
    for (const { mark, isAtStart } of starts) {
      mark.label.classList.toggle("at-line-start", isAtStart);
    }
  }

  /** The mark of a reading, to bring it into view. */
  hostOf(reading: Reading): Element {
    return this.#marks.get(reading.anchor)?.host ?? reading.anchor;
  }

  /** Draw or correct one mark; return it if it was just put inside its setting's name. */
  #showOne(reading: Reading): Mark | null {
    const { anchor } = reading;
    const mark = this.#marks.get(anchor) ?? newMark();
    this.#marks.set(anchor, mark);
    const words = markWords(reading);
    if (mark.label.textContent !== words) {
      mark.label.textContent = words;
      mark.label.className = `mark ${reading.state}${mark.label.classList.contains("at-line-start") ? " at-line-start" : ""}`;
    }
    const redraws = this.#redraws.get(anchor) ?? 0;
    if (mark.isInPlace() || redraws > MOST_REDRAWS) {
      return null;
    }
    this.#redraws.set(anchor, redraws + 1);
    if (reading.placement === "before") {
      anchor.before(mark.host);
      mark.isInPlace = () => mark.host.nextElementSibling === anchor;
      return null;
    }
    anchor.append(mark.host);
    mark.isInPlace = () => mark.host.parentElement === anchor;
    return mark;
  }
}
