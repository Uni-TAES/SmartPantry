import { describe, expect, it } from "vitest";
import { parseQuantity } from "../quantity";

describe("parseQuantity", () => {
  it.each([
    ["", null],
    ["   ", null],
    ["2", 2],
    ["1.5", 1.5],
    ["1,5", 1.5],
    ["0", 0],
    ["-1", -1],
  ])("reads %j as %j", (text, expected) => {
    expect(parseQuantity(text)).toBe(expected);
  });

  it.each(["-", "1e", "1e3", "abc", ".5", "1..2", "2 liters"])(
    "reads %j as not a number",
    (text) => {
      expect(parseQuantity(text)).toBeNaN();
    },
  );
});