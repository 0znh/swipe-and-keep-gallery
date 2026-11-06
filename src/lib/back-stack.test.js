import { describe, expect, test } from "bun:test";
import { createBackStack } from "./back-stack";

describe("Android Back", () => {
  test("closes only the most recently opened window", () => {
    const stack = createBackStack();
    const closed = [];
    stack.push(() => closed.push("settings"));
    stack.push(() => closed.push("confirmation"));
    stack.back();
    expect(closed).toEqual(["confirmation"]);
  });
  test("returns to the preceding menu after a window closes", () => {
    const stack = createBackStack();
    const closed = [];
    stack.push(() => closed.push("trash"));
    const remove = stack.push(() => closed.push("confirmation"));
    remove();
    stack.back();
    expect(closed).toEqual(["trash"]);
  });
  test("does nothing on the main screen after the last window closes", () => {
    const stack = createBackStack();
    let closes = 0;
    const remove = stack.push(() => closes++);
    remove();
    stack.back();
    expect(closes).toBe(0);
  });
});