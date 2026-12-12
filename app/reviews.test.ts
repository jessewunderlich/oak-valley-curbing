import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { REVIEWS, GOOGLE_BUSINESS_URL, reviewSchema, safeHttpsUrl } from "./reviews.ts";

describe("shipped defaults", () => {
  it("has no reviews and no Google URL (never fabricate)", () => {
    assert.deepEqual(REVIEWS, []);
    assert.equal(GOOGLE_BUSINESS_URL, "");
  });
});

describe("reviewSchema", () => {
  it("emits nothing for no reviews", () => {
    assert.deepEqual(reviewSchema([]), {});
  });

  it("emits nothing for reviews without a rating", () => {
    assert.deepEqual(reviewSchema([{ author: "A", text: "Great" }]), {});
  });

  it("ignores out-of-range ratings", () => {
    assert.deepEqual(reviewSchema([{ author: "A", text: "x", rating: 6 }]), {});
    assert.deepEqual(reviewSchema([{ author: "A", text: "x", rating: 0 }]), {});
  });

  it("aggregates real rated reviews", () => {
    const out = reviewSchema([
      { author: "A", text: "x", rating: 5 },
      { author: "B", text: "y", rating: 4 },
    ]) as { aggregateRating: { ratingValue: number; reviewCount: number } };
    assert.equal(out.aggregateRating.ratingValue, 4.5);
    assert.equal(out.aggregateRating.reviewCount, 2);
  });
});

describe("safeHttpsUrl", () => {
  it("accepts https", () => {
    assert.equal(safeHttpsUrl("https://g.page/r/abc"), "https://g.page/r/abc");
  });
  it("rejects empty, http, javascript:, and junk", () => {
    for (const bad of [undefined, "", "  ", "http://x.com", "javascript:alert(1)", "not a url"]) {
      assert.equal(safeHttpsUrl(bad), "");
    }
  });
});
