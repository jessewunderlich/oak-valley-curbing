// Customer reviews shown on the page.
//
// Ships EMPTY on purpose: never add a review that was not written by a real
// customer who agreed to have it shown. The Reviews section stays hidden until
// there is at least one entry below or a Google Business Profile URL is set.
//
// To add a review, append an object to REVIEWS (author, text, optional rating
// 1-5, optional date as YYYY-MM-DD, optional source link). To link to Google,
// set NEXT_PUBLIC_GOOGLE_BUSINESS_URL in Vercel (or paste the https URL into
// GOOGLE_BUSINESS_URL_FALLBACK).

export type Review = {
  author: string;
  text: string;
  /** Whole number 1-5. Leave out if unknown. */
  rating?: number;
  /** YYYY-MM-DD */
  date?: string;
  /** Link to the original review, if public. */
  url?: string;
};

export const REVIEWS: Review[] = [];

const GOOGLE_BUSINESS_URL_FALLBACK = "";

/** Returns the URL only if it is a plain https URL; otherwise "". */
export function safeHttpsUrl(value: string | undefined): string {
  const text = (value ?? "").trim();
  if (!text) return "";
  try {
    const url = new URL(text);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export const GOOGLE_BUSINESS_URL = safeHttpsUrl(
  process.env.NEXT_PUBLIC_GOOGLE_BUSINESS_URL || GOOGLE_BUSINESS_URL_FALLBACK,
);

/**
 * JSON-LD fragment for the business schema. Returns {} unless there is real,
 * rated review data. Google ignores self-served review markup for local
 * businesses in rich results and requires reviews to be genuine and
 * verifiable, so this stays empty until real data exists.
 */
export function reviewSchema(reviews: Review[]): Record<string, unknown> {
  const rated = reviews.filter(
    (r) =>
      Number.isInteger(r.rating) &&
      (r.rating as number) >= 1 &&
      (r.rating as number) <= 5,
  );
  if (rated.length === 0) return {};
  const total = rated.reduce((sum, r) => sum + (r.rating as number), 0);
  return {
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: Number((total / rated.length).toFixed(1)),
      reviewCount: rated.length,
      bestRating: 5,
      worstRating: 1,
    },
    review: rated.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      reviewBody: r.text,
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
      ...(r.date ? { datePublished: r.date } : {}),
    })),
  };
}
