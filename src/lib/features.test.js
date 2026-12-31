import { describe, expect, test } from "bun:test";
import { isNewer } from "./compare-versions";
import { translate } from "./i18n";

describe("versions and translations", () => {
  test("compares numerically", () => {
    expect(isNewer("1.10.0", "1.9.0")).toBe(true);
    expect(isNewer("1.1.0", "1.1.0")).toBe(false);
    expect(isNewer("1.0.9", "1.1.0")).toBe(false);
    expect(isNewer("latest", "1.1.0")).toBe(false);
  });
  test("translates and fills variables", () => {
    expect(translate("{n} restants", { n: 3 }, "en")).toBe("3 left");
    expect(translate("{n} restants", { n: 3 }, "fr")).toBe("3 restants");
    expect(translate("Garder", {}, "es")).toBe("Guardar");
  });
});
