/** Runtime guards and badge formatting for extension messages. */
import { describe, expect, it } from "vitest";

import {
  badgeTextForCount,
  isCountNotice,
  MAX_BADGE_COUNT,
  MAX_REPORTED_SETTINGS,
} from "../src/messages.ts";

describe("isCountNotice", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["a string", "count"],
    ["a number", 12],
    ["a boolean", true],
    ["an empty object", {}],
    ["a wrong kind", { kind: "report", lessPrivate: 1 }],
    ["a missing count", { kind: "count" }],
    ["a non-number count", { kind: "count", lessPrivate: "3" }],
    ["NaN", { kind: "count", lessPrivate: Number.NaN }],
    ["Infinity", { kind: "count", lessPrivate: Number.POSITIVE_INFINITY }],
    ["negative Infinity", { kind: "count", lessPrivate: Number.NEGATIVE_INFINITY }],
    ["a negative integer", { kind: "count", lessPrivate: -1 }],
    ["a non-integer", { kind: "count", lessPrivate: 1.5 }],
    ["a count above the maximum", { kind: "count", lessPrivate: MAX_REPORTED_SETTINGS + 1 }],
  ])("rejects %s", (_label, candidate) => {
    expect(isCountNotice(candidate)).toBe(false);
  });

  it.each([
    ["zero", { kind: "count", lessPrivate: 0 }],
    ["a positive count", { kind: "count", lessPrivate: 12 }],
    ["the maximum count", { kind: "count", lessPrivate: MAX_REPORTED_SETTINGS }],
  ])("accepts %s", (_label, candidate) => {
    expect(isCountNotice(candidate)).toBe(true);
  });
});

describe("badgeTextForCount", () => {
  it.each([
    [0, ""],
    [7, "7"],
    [MAX_BADGE_COUNT, "999"],
    [1500, "999+"],
  ])("formats %d as %j", (lessPrivate, expectedText) => {
    expect(badgeTextForCount(lessPrivate)).toBe(expectedText);
  });
});
