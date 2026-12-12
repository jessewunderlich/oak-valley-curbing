"use client";

import { useState } from "react";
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
  type AddOn,
} from "./estimate";

const OPTIONS: { key: AddOn; label: string }[] = [
  { key: "color", label: "Color" },
  { key: "stamp", label: "Stamp" },
  { key: "trenching", label: "Trenching" },
];

const inputClass =
  "mt-1 w-full px-3 py-2 rounded-lg border border-[var(--muted)]/40 focus:border-[var(--accent)] focus:outline-none";

export default function Estimator() {
  const [length, setLength] = useState("");
  const [selected, setSelected] = useState<Record<AddOn, boolean>>({
    color: false,
    stamp: false,
    trenching: false,
  });

  const trimmed = length.trim();
  const result = trimmed
    ? computeEstimate({ lengthFt: parseLengthFeet(length), ...selected })
    : null;

  return (
    <section
      id="estimate"
      aria-labelledby="estimate-heading"
      className="bg-white py-24 border-y border-[var(--muted)]/20"
    >
      <div className="max-w-6xl mx-auto px-5 grid md:grid-cols-2 gap-12">
        <div>
          <p className="uppercase tracking-[0.2em] text-xs text-[var(--accent)] mb-3">
            Price estimator
          </p>
          <h2
            id="estimate-heading"
            className="font-display text-4xl md:text-5xl mb-5"
          >
            Get a ballpark in seconds.
          </h2>
          <p className="text-[var(--foreground)]/75 leading-relaxed">
            Curbing runs about {formatUSD(BASE_PER_FT_LOW)} to{" "}
            {formatUSD(BASE_PER_FT_HIGH)} per linear foot. Enter your length and
            pick any options for a rough range. The minimum job is{" "}
            {MINIMUM_FEET} feet, and jobs under {SHORT_JOB_THRESHOLD_FT} feet
            add {formatUSD(SHORT_JOB_SURCHARGE)} per foot.
          </p>
        </div>

        <form
          className="bg-[var(--background)] rounded-2xl p-7 border border-[var(--muted)]/30 space-y-5"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          <div>
            <label htmlFor="estimate-length" className="block">
              <span className="text-sm text-[var(--foreground)]/70">
                Length of curbing (feet)
              </span>
            </label>
            <input
              id="estimate-length"
              name="estimateLength"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="For example 120"
              value={length}
              onChange={(e) => setLength(e.target.value)}
              aria-describedby="estimate-result"
              aria-invalid={result?.ok === false}
              className={inputClass}
            />
          </div>

          <fieldset>
            <legend className="text-sm text-[var(--foreground)]/70">
              Options (+{formatUSD(ADD_ON_PER_FT)} per foot each)
            </legend>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
              {OPTIONS.map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    checked={selected[key]}
                    onChange={(e) =>
                      setSelected((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="h-5 w-5 accent-[var(--accent)]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div id="estimate-result" aria-live="polite" className="text-sm">
            {result === null && (
              <p className="text-[var(--foreground)]/75">
                Enter a length to see an estimate.
              </p>
            )}
            {result?.ok === false && result.reason === "invalid" && (
              <p className="text-red-800">
                Enter the length as a number of feet, like 120.
              </p>
            )}
            {result?.ok === false && result.reason === "too_long" && (
              <p className="text-[var(--foreground)]/75">
                That is a big job. Please use the quote form below or call so we
                can price it properly (estimates go up to{" "}
                {MAX_FEET.toLocaleString("en-US")} feet).
              </p>
            )}
            {result?.ok === true && (
              <div>
                <p className="font-display text-3xl md:text-4xl">
                  {formatUSD(result.low)} to {formatUSD(result.high)}
                </p>
                <p className="mt-2 text-[var(--foreground)]/75">
                  {result.billedFeet.toLocaleString("en-US")} ft at{" "}
                  {formatUSD(result.perFootLow)} to{" "}
                  {formatUSD(result.perFootHigh)} per foot.
                </p>
                {result.minimumApplied && (
                  <p className="mt-1 text-[var(--foreground)]/75">
                    The {MINIMUM_FEET}-foot minimum applies, so this is priced
                    as {MINIMUM_FEET} feet.
                  </p>
                )}
                {result.shortJobSurchargeApplied && (
                  <p className="mt-1 text-[var(--foreground)]/75">
                    Includes the {formatUSD(SHORT_JOB_SURCHARGE)} per foot
                    short-job charge for jobs under {SHORT_JOB_THRESHOLD_FT}{" "}
                    feet.
                  </p>
                )}
              </div>
            )}
          </div>

          <p className="text-xs text-[var(--foreground)]/75">
            Estimate only; final price after an on-site look.
          </p>
          <a
            href="#quote"
            className="block w-full text-center px-6 py-3 rounded-full bg-[var(--accent)] text-white font-medium hover:bg-[#634a31] transition-colors"
          >
            Get a Free Quote
          </a>
        </form>
      </div>
    </section>
  );
}
