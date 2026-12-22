/**
 * Reads a settings page: which known settings are on it, how each is set, and where its mark goes.
 *
 * It starts from the page's controls and asks what each is called, because a name can stand
 * anywhere on a page but a control belongs to one setting. Where two settings can't be told
 * apart, it reads neither: a mark on the wrong switch is worse than none. It changes nothing.
 */
import type { AnswerChoice, Setting } from "./catalogue.ts";

/** The mark's own element name. */
export const MARK_TAG = "settings-map-mark";

/** How a setting is set. "unknown" when the page doesn't show it here. */
export type SettingState = "private" | "less-private" | "unknown";

/** One setting, as a page shows it. */
export interface Reading {
  /** The setting's name on this page. */
  readonly label: string;
  /** The more private choice, in the page's terms: "Off", "Only me". */
  readonly choiceWords: string;
  readonly state: SettingState;
  /** The element the mark goes in, or before. */
  readonly anchor: Element;
  readonly placement: "inside" | "before";
  /** Whether the mark sits on the private answer itself, so it need not name it. */
  readonly isOnAnswer: boolean;
}

/** Some words of the page and the element that holds them. */
interface Line {
  readonly words: string;
  readonly element: Element;
}

const SWITCHES = 'input[type="checkbox"], [role="switch"], [role="checkbox"]';
const ANSWERS = 'input[type="radio"], [role="radio"], [role="menuitemradio"]';
const BUTTONS = 'button, [role="button"]';
const HEADINGS = 'h1, h2, h3, h4, [role="heading"]';
const CONTROLS = `${SWITCHES}, ${ANSWERS}`;

/** How far up from a control or a name its row can be. */
const ROW_LEVELS = 9;

/** Words that say how a switch is set, and so never name it. */
const STATE_WORDS = new Set(["on", "off"]);

/** Every answer the sites give to the questions Settings Map knows, to tell one from other words. */
const KNOWN_ANSWERS = new Set([
  ...["public", "everyone", "anyone", "friends", "friends of friends", "specific friends"],
  ...["friends except...", "close friends", "custom", "only me", "only you", "no one", "nobody"],
  ...["followers", "your followers", "possible connections", "on", "off"],
]);

/**
 * Put words in one form: small letters, plain quotes, single spaces, American spelling, no closing
 * mark, and none of the characters that show nothing.
 */
export function plainWords(words: string): string {
  return words
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/…/g, "...")
    .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "")
    .replace(/personalis/g, "personaliz")
    .replace(/behaviour/g, "behavior")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<!\.)[.:]$/, "");
}

/** The catalogue's own words in that form, worked out once: they are compared with every line. */
const PLAIN_LABELS = new WeakMap<Setting, ReadonlySet<string>>();

/** Say whether the page shows an element. Elements away from the screen but in the page count. */
function isShown(element: Element): boolean {
  return element.checkVisibility({ visibilityProperty: true });
}

/** The lines of words shown in an element, in the page's order, leaving out icons and marks. */
function linesIn(root: Element): Line[] {
  const lines: Line[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const element = node.parentElement;
    const words = node.nodeValue?.trim() ?? "";
    if (
      words !== "" &&
      element !== null &&
      element.closest('script, style, noscript, [aria-hidden="true"], [contenteditable="true"]') ===
        null &&
      isShown(element)
    ) {
      lines.push({ words, element });
    }
  }
  return lines;
}

/** Say whether an element has no controls of a kind but these. */
function holdsOnly(element: Element, selector: string, own: readonly Element[]): boolean {
  return [...element.querySelectorAll(selector)].every((control) => own.includes(control));
}

/** What the page's own markup calls a control, line by line; none when it doesn't say. */
function statedNames(control: Element): Line[] {
  const labelledBy = control.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
  const around = control.closest("label");
  const labels = [
    ...labelledBy.flatMap((id) => document.getElementById(id) ?? []),
    // Not `control.labels`, which searches the whole page again for every control.
    ...(control.id === ""
      ? []
      : document.querySelectorAll(`label[for="${CSS.escape(control.id)}"]`)),
    ...(around === null ? [] : [around]),
  ];
  return labels.flatMap(linesIn);
}

/** The words nearest a control in its own row, or none when the row holds another control. */
function rowLines(control: Element): Line[] {
  let row: Element | null = control;
  for (let level = 0; level < ROW_LEVELS && row !== null && row !== document.body; level += 1) {
    if (!holdsOnly(row, CONTROLS, [control])) {
      return [];
    }
    const lines = linesIn(row).filter(({ words }) => !STATE_WORDS.has(plainWords(words)));
    if (lines.length > 0) {
      return lines;
    }
    row = row.parentElement;
  }
  return [];
}

/** The name of a control: its element on the page, or null for one only a screen reader is told. */
interface ControlName {
  readonly words: string;
  readonly element: Element | null;
}

/** What a control may be called, the surest first. */
function namesOf(control: Element): ControlName[] {
  const stated = statedNames(control);
  // A row's first line names it; the lines after it explain.
  const row = stated.length > 0 ? stated : rowLines(control).slice(0, 1);
  const ariaLabel = control.getAttribute("aria-label");
  if (ariaLabel === null || ariaLabel.trim() === "") {
    return row;
  }
  const spoken = plainWords(ariaLabel);
  const shown = [...stated, ...rowLines(control)].find(({ words }) => plainWords(words) === spoken);
  return [{ words: ariaLabel, element: shown?.element ?? null }, ...row];
}

/** Say whether a switch, tick box or answer is chosen; null when it is neither one nor the other. */
function isChosen(control: Element): boolean | null {
  if (control instanceof HTMLInputElement) {
    return control.indeterminate ? null : control.checked;
  }
  const checked = control.getAttribute("aria-checked");
  return checked === "true" ? true : checked === "false" ? false : null;
}

/** The state of a setting that is private or not, or can't be told. */
function stateOf(isPrivate: boolean | null): SettingState {
  return isPrivate === null ? "unknown" : isPrivate ? "private" : "less-private";
}

/** Say whether an answer on the page is one of a choice's private ones. */
function isPrivateAnswer(words: string, choice: AnswerChoice): boolean {
  const plain = plainWords(words);
  return choice.privateAnswers.some((privateAnswer) => {
    const wanted = plainWords(privateAnswer);
    return wanted.endsWith("...")
      ? plain.startsWith(wanted.slice(0, -3).trimEnd())
      : plain === wanted;
  });
}

/** Say whether words are one of a setting's names. */
function isNameOf(words: string, setting: Setting): boolean {
  let labels = PLAIN_LABELS.get(setting);
  if (labels === undefined) {
    labels = new Set(setting.labels.map(plainWords));
    PLAIN_LABELS.set(setting, labels);
  }
  return labels.has(plainWords(words));
}

/** Find the setting a switch goes by one name of, or undefined. */
function switchNamed(name: ControlName, settings: readonly Setting[]): Setting | undefined {
  return settings.find((known) => known.choice.kind === "switch" && isNameOf(name.words, known));
}

/**
 * Count the switches a page shows that Settings Map has no private choice for, so the popup can say
 * that a switch without a mark isn't one it approves of.
 *
 * @param root - The page's body.
 * @param settings - The settings it knows here.
 * @returns How many there are, a switch drawn over its own tick box counted once.
 */
export function countUnknownSwitches(root: Element, settings: readonly Setting[]): number {
  const possible = possibleOn(linesIn(root), settings);
  return [...root.querySelectorAll(SWITCHES)].filter(
    (control) =>
      isShown(control) &&
      !control.parentElement?.closest(SWITCHES) &&
      !namesOf(control).some((name) => switchNamed(name, possible) !== undefined),
  ).length;
}

/** Read the settings a page's switches and tick boxes hold. */
function readSwitches(root: Element, settings: readonly Setting[]): Reading[] {
  return [...root.querySelectorAll(SWITCHES)].flatMap((control): Reading[] => {
    for (const name of namesOf(control)) {
      const setting = switchNamed(name, settings);
      if (setting?.choice.kind === "switch") {
        const isOn = isChosen(control);
        return [
          {
            label: name.words,
            choiceWords: setting.choice.isOn ? "On" : "Off",
            state: stateOf(isOn === null ? null : isOn === setting.choice.isOn),
            anchor: name.element ?? control,
            placement: name.element === null ? "before" : "inside",
            isOnAnswer: false,
          },
        ];
      }
    }
    return [];
  });
}

/** The answers given together with one: the other answers to its question. */
function answersWith(control: Element): Element[] {
  if (control instanceof HTMLInputElement && control.name !== "") {
    return [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter(
      (other) => other.name === control.name && other.form === control.form,
    );
  }
  const group = control.closest('[role="radiogroup"], fieldset, [role="menu"], [role="dialog"]');
  return group === null ? [control] : [...group.querySelectorAll(ANSWERS)];
}

/** How long an answer has to be to say by itself which setting it belongs to. */
const TELLING_ANSWER_LENGTH = 30;

/** The setting whose private answer is worded so fully that no other question could have it. */
function settingByAnswer(words: string, settings: readonly Setting[]): Setting | undefined {
  return settings.find(
    ({ choice }) =>
      choice.kind === "answer" &&
      isPrivateAnswer(words, {
        ...choice,
        privateAnswers: choice.privateAnswers.filter(
          (answer) => answer.length >= TELLING_ANSWER_LENGTH,
        ),
      }),
  );
}

/** What a group of answers is about: the setting, and its name on the page. */
interface Question {
  readonly setting: Setting;
  readonly label: string;
}

/**
 * Find the question a group of answers belongs to: the nearest setting named above them, no
 * further up than their own dialog, or than another question's controls. Null when two are as near.
 */
function questionOf(answers: readonly Element[], settings: readonly Setting[]): Question | null {
  let around = answers[0]?.parentElement ?? null;
  while (around !== null && holdsOnly(around, CONTROLS, answers)) {
    const lines = linesIn(around);
    const questions = settings.flatMap((setting): Question[] => {
      const name = lines.find(({ words }) => isNameOf(words, setting));
      return name === undefined ? [] : [{ setting, label: name.words }];
    });
    if (questions.length > 0) {
      return questions.length === 1 ? (questions[0] ?? null) : null;
    }
    if (around === document.body || around.matches('[role="dialog"], dialog')) {
      return null;
    }
    around = around.parentElement;
  }
  return null;
}

/** Read the questions a page gives as a list of answers to pick from. */
function readAnswers(root: Element, settings: readonly Setting[]): Reading[] {
  const handled = new Set<Element>();
  return [...root.querySelectorAll(ANSWERS)].flatMap((control): Reading[] => {
    if (handled.has(control)) {
      return [];
    }
    const answers = answersWith(control);
    for (const answer of answers) {
      handled.add(answer);
    }
    const named = answers.flatMap((answer) => {
      const name = namesOf(answer)[0];
      return name === undefined ? [] : [{ ...name, isChosen: isChosen(answer), answer }];
    });
    const telling = named
      .map(({ words }) => settingByAnswer(words, settings))
      .find((setting) => setting !== undefined);
    const question =
      telling === undefined
        ? questionOf(
            answers,
            settings.filter(({ choice }) => choice.kind === "answer"),
          )
        : { setting: telling, label: telling.labels[0] };
    const chosen = named.filter((answer) => answer.isChosen === true);
    if (question?.setting.choice.kind !== "answer" || chosen.length > 1) {
      return [];
    }
    const { choice } = question.setting;
    const state = stateOf(
      chosen[0] === undefined ? null : isPrivateAnswer(chosen[0].words, choice),
    );
    return named
      .filter(({ words }) => isPrivateAnswer(words, choice))
      .map(({ element, answer }) => ({
        label: question.label,
        choiceWords: choice.words,
        state,
        anchor: element ?? answer,
        placement: element === null ? "before" : "inside",
        isOnAnswer: true,
      }));
  });
}

/** The row a setting's name is in: as far up as the words after the name are its own. */
function rowsAbove(name: Element): Element[] {
  const rows: Element[] = [];
  let row: Element | null = name;
  while (row !== null && row !== document.body && rows.length < ROW_LEVELS) {
    rows.push(row);
    row = row.parentElement;
  }
  return rows;
}

/** The answer a row says is chosen, in words or in a drop-down list; null when it says none. */
function answerInRow(name: Line, choice: AnswerChoice): string | null {
  for (const row of rowsAbove(name.element)) {
    const lists = [...row.querySelectorAll("select")];
    const listed = lists[0]?.selectedOptions[0]?.text;
    if (lists.length === 1 && listed !== undefined) {
      return listed;
    }
    const others = linesIn(row).filter(
      ({ element, words }) =>
        !name.element.contains(element) &&
        words !== name.words &&
        element.closest("select") === null,
    );
    const answers = others.filter(
      ({ words }) => KNOWN_ANSWERS.has(plainWords(words)) || isPrivateAnswer(words, choice),
    );
    // Another question in reach means the row was left behind.
    if (answers.length > 1 || others.some(({ words }) => words.trim().endsWith("?"))) {
      return null;
    }
    if (answers.length === 1) {
      return answers[0]?.words ?? null;
    }
  }
  return null;
}

/** Whether a setting is on, from the one "Turn off" or "Turn on" button in its part of the page. */
function isOnByButton(name: Element): boolean | null {
  for (const row of rowsAbove(name)) {
    const said = [...row.querySelectorAll(BUTTONS)]
      .filter(isShown)
      .flatMap((button) => plainWords(linesIn(button)[0]?.words ?? ""))
      .filter((words) => words === "turn on" || words === "turn off");
    if (said.length > 0) {
      return said.length === 1 ? said[0] === "turn off" : null;
    }
  }
  return null;
}

/** Where a page names a setting without being the place to change it: its title and its menus. */
const MENTIONS = 'h1, nav, [role="navigation"], option';

/** Read the settings a page names with their answer beside them, to be changed a click further. */
function readRows(lines: readonly Line[], settings: readonly Setting[]): Reading[] {
  return lines.flatMap(({ words: label, element }): Reading[] => {
    const choice = settings
      .filter((known) => isNameOf(label, known))
      .map((known) => known.choice)
      .find((known) => known.kind === "answer");
    if (choice === undefined || element.closest(MENTIONS) !== null) {
      return [];
    }
    const chosen = answerInRow({ words: label, element }, choice);
    // Only a whole question is sure to be the setting itself when its answer isn't shown.
    if (chosen === null && !label.endsWith("?")) {
      return [];
    }
    return [
      {
        label,
        choiceWords: choice.words,
        state: stateOf(chosen === null ? null : isPrivateAnswer(chosen, choice)),
        anchor: element,
        placement: "inside",
        isOnAnswer: false,
      },
    ];
  });
}

/** Read the settings that have a heading and a "Turn off" button of their own. */
function readTurnOffs(lines: readonly Line[], settings: readonly Setting[]): Reading[] {
  return settings.flatMap((setting): Reading[] => {
    if (setting.choice.kind !== "turn-off") {
      return [];
    }
    for (const { words: label, element } of lines) {
      // Other pages mention these settings in passing; only a heading says the button is theirs.
      if (isNameOf(label, setting) && element.closest(HEADINGS) !== null) {
        const isOn = isOnByButton(element);
        if (isOn !== null) {
          return [
            {
              label,
              choiceWords: "Off",
              state: stateOf(!isOn),
              anchor: element,
              placement: "inside",
              isOnAnswer: false,
            },
          ];
        }
      }
    }
    return [];
  });
}

/** The settings that can be on a page with these lines: those whose heading is there, if any. */
function possibleOn(lines: readonly Line[], settings: readonly Setting[]): readonly Setting[] {
  const onPage = new Set(lines.map(({ words }) => plainWords(words)));
  return settings.filter(({ under }) => under === undefined || onPage.has(plainWords(under)));
}

/**
 * Read a settings page.
 *
 * @param root - The page's body.
 * @param settings - The settings to look for (`settingsOf` in `catalogue.ts`).
 * @returns Every setting found, in no order. A question whose answers are open to pick from is read
 *   from them alone.
 */
export function readSettings(root: Element, settings: readonly Setting[]): Reading[] {
  const lines = linesIn(root);
  const possible = possibleOn(lines, settings);
  const answers = readAnswers(root, possible);
  const answered = new Set(answers.map(({ label }) => plainWords(label)));
  const rows = readRows(lines, possible).filter(({ label }) => !answered.has(plainWords(label)));
  return [
    ...readSwitches(root, possible),
    ...answers,
    ...rows,
    ...readTurnOffs(lines, possible),
  ].filter(({ anchor, placement }) => placement === "before" || isShown(anchor));
}
