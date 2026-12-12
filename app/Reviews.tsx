import { GOOGLE_BUSINESS_URL, REVIEWS } from "./reviews";

// Renders nothing until there is at least one real review or a Google
// Business Profile link. See app/reviews.ts.
export default function Reviews() {
  const hasReviews = REVIEWS.length > 0;
  if (!hasReviews && !GOOGLE_BUSINESS_URL) return null;

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="max-w-6xl mx-auto px-5 py-24"
    >
      <div className="max-w-2xl mb-12">
        <p className="uppercase tracking-[0.2em] text-xs text-[var(--accent)] mb-3">
          Reviews
        </p>
        <h2
          id="reviews-heading"
          className="font-display text-4xl md:text-5xl"
        >
          What customers say.
        </h2>
      </div>
      {hasReviews && (
        <div className="grid md:grid-cols-3 gap-6">
          {REVIEWS.map((r) => (
            <figure
              key={`${r.author}-${r.date ?? r.text.slice(0, 20)}`}
              className="p-7 rounded-2xl bg-white border border-[var(--muted)]/30"
            >
              {typeof r.rating === "number" && (
                <p
                  className="text-[var(--accent)] mb-3"
                  role="img"
                  aria-label={`${r.rating} out of 5 stars`}
                >
                  {"★".repeat(r.rating)}
                  <span className="text-[var(--muted)]">
                    {"★".repeat(Math.max(0, 5 - r.rating))}
                  </span>
                </p>
              )}
              <blockquote className="text-[var(--foreground)]/85 leading-relaxed">
                {r.text}
              </blockquote>
              <figcaption className="mt-4 text-sm text-[var(--foreground)]/75">
                {r.author}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {GOOGLE_BUSINESS_URL && (
        <p className={hasReviews ? "mt-8" : ""}>
          <a
            href={GOOGLE_BUSINESS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block px-6 py-3 rounded-full border border-[var(--accent)] text-[var(--accent)] font-medium hover:bg-[var(--accent)] hover:text-white transition-colors"
          >
            Read our Google reviews
          </a>
        </p>
      )}
    </section>
  );
}
