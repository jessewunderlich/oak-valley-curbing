import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ADD_ON_PER_FT,
  BASE_PER_FT_HIGH,
  BASE_PER_FT_LOW,
  MAX_FEET,
  MINIMUM_FEET,
  SHORT_JOB_SURCHARGE,
  SHORT_JOB_THRESHOLD_FT,
  computeEstimate,
  formatUSD,
  parseLengthFeet,
  type EstimateOk,
} from "./estimate.ts";

function ok(input: Parameters<typeof computeEstimate>[0]): EstimateOk {
  const result = computeEstimate(input);
  assert.equal(result.ok, true);
  return result as EstimateOk;
}

describe("constants", () => {
  it("match Dan's notes", () => {
    assert.equal(BASE_PER_FT_LOW, 8);
    assert.equal(BASE_PER_FT_HIGH, 12);
    assert.equal(ADD_ON_PER_FT, 1);
    assert.equal(MINIMUM_FEET, 60);
    assert.equal(SHORT_JOB_THRESHOLD_FT, 100);
    assert.equal(SHORT_JOB_SURCHARGE, 1);
  });
});

describe("invalid input", () => {
  for (const bad of [0, -1, -100, Number.NaN, Infinity, -Infinity]) {
    it(`rejects ${bad}`, () => {
      assert.deepEqual(computeEstimate({ lengthFt: bad }), {
        ok: false,
        reason: "invalid",
      });
    });
  }

  it("rejects non-number values that slip past types", () => {
    assert.equal(
      computeEstimate({ lengthFt: "100" as unknown as number }).ok,
      false,
    );
  });

  it("rejects huge input instead of quoting it", () => {
    assert.deepEqual(computeEstimate({ lengthFt: MAX_FEET + 1 }), {
      ok: false,
      reason: "too_long",
    });
    assert.deepEqual(computeEstimate({ lengthFt: 1e12 }), {
      ok: false,
      reason: "too_long",
    });
  });

  it("accepts exactly MAX_FEET", () => {
    assert.equal(computeEstimate({ lengthFt: MAX_FEET }).ok, true);
  });
});

describe("minimum job", () => {
  it("prices anything below 60 ft as 60 ft", () => {
    const r = ok({ lengthFt: 10 });
    assert.equal(r.billedFeet, 60);
    assert.equal(r.minimumApplied, true);
    // 60 ft is also under 100 ft, so the short-job surcharge applies: $9-$13.
    assert.equal(r.low, 60 * 9);
    assert.equal(r.high, 60 * 13);
  });

  it("does not flag the minimum at exactly 60 ft", () => {
    const r = ok({ lengthFt: 60 });
    assert.equal(r.billedFeet, 60);
    assert.equal(r.minimumApplied, false);
  });

  it("59.9 ft is billed as 60", () => {
    const r = ok({ lengthFt: 59.9 });
    assert.equal(r.billedFeet, 60);
    assert.equal(r.minimumApplied, true);
  });
});

describe("short-job surcharge boundary", () => {
  it("applies at 99 ft", () => {
    const r = ok({ lengthFt: 99 });
    assert.equal(r.shortJobSurchargeApplied, true);
    assert.equal(r.perFootLow, 9);
    assert.equal(r.perFootHigh, 13);
    assert.equal(r.low, 99 * 9);
    assert.equal(r.high, 99 * 13);
  });

  it("does not apply at exactly 100 ft ('under 100' is strict)", () => {
    const r = ok({ lengthFt: 100 });
    assert.equal(r.shortJobSurchargeApplied, false);
    assert.equal(r.perFootLow, 8);
    assert.equal(r.perFootHigh, 12);
    assert.equal(r.low, 800);
    assert.equal(r.high, 1200);
  });

  it("99 ft costs more per foot than 100 ft", () => {
    const a = ok({ lengthFt: 99 });
    const b = ok({ lengthFt: 100 });
    assert.ok(a.perFootLow > b.perFootLow);
    assert.ok(a.low > 0 && a.high > 0);
  });

  it("does not apply well above the threshold", () => {
    assert.equal(ok({ lengthFt: 500 }).shortJobSurchargeApplied, false);
  });
});

describe("add-ons (at 200 ft, no surcharge)", () => {
  it("none: $8-$12", () => {
    const r = ok({ lengthFt: 200 });
    assert.deepEqual(r.addOnsSelected, []);
    assert.equal(r.low, 1600);
    assert.equal(r.high, 2400);
  });

  for (const key of ["color", "stamp", "trenching"] as const) {
    it(`${key}: +$1/ft`, () => {
      const r = ok({ lengthFt: 200, [key]: true });
      assert.deepEqual(r.addOnsSelected, [key]);
      assert.equal(r.perFootLow, 9);
      assert.equal(r.perFootHigh, 13);
      assert.equal(r.low, 1800);
      assert.equal(r.high, 2600);
    });
  }

  it("all three: +$3/ft", () => {
    const r = ok({ lengthFt: 200, color: true, stamp: true, trenching: true });
    assert.deepEqual(r.addOnsSelected, ["color", "stamp", "trenching"]);
    assert.equal(r.perFootLow, 11);
    assert.equal(r.perFootHigh, 15);
    assert.equal(r.low, 2200);
    assert.equal(r.high, 3000);
  });

  it("add-ons and short-job surcharge stack", () => {
    const r = ok({ lengthFt: 80, color: true, stamp: true, trenching: true });
    assert.equal(r.perFootLow, 8 + 3 + 1);
    assert.equal(r.perFootHigh, 12 + 3 + 1);
    assert.equal(r.low, 80 * 12);
    assert.equal(r.high, 80 * 16);
  });

  it("false and undefined add-ons are ignored", () => {
    const r = ok({ lengthFt: 200, color: false, stamp: undefined });
    assert.deepEqual(r.addOnsSelected, []);
  });
});

describe("rounding and ordering", () => {
  it("rounds totals to whole dollars", () => {
    // 100.5 ft x $8 = 804, x $12 = 1206: integers. Use a fraction that is not.
    const r = ok({ lengthFt: 100.3 });
    assert.equal(Number.isInteger(r.low), true);
    assert.equal(Number.isInteger(r.high), true);
    assert.equal(r.low, Math.round(100.3 * 8)); // 802.4 -> 802
    assert.equal(r.low, 802);
    assert.equal(r.high, 1204); // 1203.6 -> 1204
  });

  it("rounds .5 up", () => {
    const r = ok({ lengthFt: 100.5 });
    assert.equal(r.low, 804);
    assert.equal(r.high, 1206);
    const half = ok({ lengthFt: 100.0625, color: true }); // 100.0625 x 9 = 900.5625
    assert.equal(half.low, 901);
  });

  it("low is always below high", () => {
    for (const ft of [1, 59, 60, 99, 100, 101, 5000, MAX_FEET]) {
      for (const color of [false, true]) {
        const r = ok({ lengthFt: ft, color });
        assert.ok(r.low < r.high, `${ft} ft color=${color}`);
      }
    }
  });
});

describe("parseLengthFeet", () => {
  it("parses plain numbers", () => {
    assert.equal(parseLengthFeet("75"), 75);
    assert.equal(parseLengthFeet(" 75.5 "), 75.5);
    assert.equal(parseLengthFeet("1,200"), 1200);
  });

  it("returns NaN for junk", () => {
    for (const bad of ["", "  ", "abc", "-5", "1e3", "Infinity", "0x10", "5 ft", "."]) {
      assert.ok(Number.isNaN(parseLengthFeet(bad)), JSON.stringify(bad));
    }
  });

  it("zero parses but is then rejected by computeEstimate", () => {
    assert.equal(parseLengthFeet("0"), 0);
    assert.equal(computeEstimate({ lengthFt: parseLengthFeet("0") }).ok, false);
  });
});

describe("formatUSD", () => {
  it("formats whole dollars", () => {
    assert.equal(formatUSD(1600), "$1,600");
    assert.equal(formatUSD(540), "$540");
  });
});
