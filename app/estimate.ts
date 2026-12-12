// Pure pricing logic for the on-page estimator. No React, no DOM, no imports,
// so it can be unit tested with `npm test` and changed in one place.
//
// Source: Dan's handwritten notes (via Jesse).

/** Base price per linear foot, low and high end of the range (USD). */
export const BASE_PER_FT_LOW = 8;
export const BASE_PER_FT_HIGH = 12;

/** Each option adds this much per linear foot (USD). */
export const ADD_ON_PER_FT = 1;

/** Jobs shorter than this are priced as this many feet. */
export const MINIMUM_FEET = 60;

/**
 * Short-job surcharge. Dan's note reads "under [word scribbled out] 100' +$1".
 * Interpreted as: jobs UNDER 100 feet (strictly; exactly 100 is not "under")
 * add $1 per foot. Needs Dan to confirm. Change these two constants to adjust.
 */
export const SHORT_JOB_THRESHOLD_FT = 100;
export const SHORT_JOB_SURCHARGE = 1;

/** Anything longer than this is not estimated online; the visitor is asked to call. */
export const MAX_FEET = 10000;

export const ADD_ONS = ["color", "stamp", "trenching"] as const;
export type AddOn = (typeof ADD_ONS)[number];

export type EstimateInput = {
  lengthFt: number;
  color?: boolean;
  stamp?: boolean;
  trenching?: boolean;
};

export type EstimateOk = {
  ok: true;
  /** Feet actually priced (at least MINIMUM_FEET). */
  billedFeet: number;
  minimumApplied: boolean;
  shortJobSurchargeApplied: boolean;
  addOnsSelected: AddOn[];
  /** Per-foot rates including add-ons and surcharge. */
  perFootLow: number;
  perFootHigh: number;
  /** Whole-dollar totals. */
  low: number;
  high: number;
};

export type EstimateError = {
  ok: false;
  reason: "invalid" | "too_long";
};

export type EstimateResult = EstimateOk | EstimateError;

/**
 * Parse the text typed into the length field. Accepts plain positive numbers
 * such as "75", "75.5" or "1,200". Anything else (empty, letters, exponent
 * notation, negatives, Infinity) returns NaN.
 */
export function parseLengthFeet(raw: string): number {
  const text = raw.trim().replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(text)) return Number.NaN;
  return Number(text);
}

export function computeEstimate(input: EstimateInput): EstimateResult {
  const { lengthFt } = input;
  if (typeof lengthFt !== "number" || !Number.isFinite(lengthFt) || lengthFt <= 0) {
    return { ok: false, reason: "invalid" };
  }
  if (lengthFt > MAX_FEET) return { ok: false, reason: "too_long" };

  const addOnsSelected = ADD_ONS.filter((key) => input[key] === true);
  const minimumApplied = lengthFt < MINIMUM_FEET;
  const billedFeet = minimumApplied ? MINIMUM_FEET : lengthFt;
  const shortJobSurchargeApplied = billedFeet < SHORT_JOB_THRESHOLD_FT;

  const extra =
    addOnsSelected.length * ADD_ON_PER_FT +
    (shortJobSurchargeApplied ? SHORT_JOB_SURCHARGE : 0);
  const perFootLow = BASE_PER_FT_LOW + extra;
  const perFootHigh = BASE_PER_FT_HIGH + extra;

  return {
    ok: true,
    billedFeet,
    minimumApplied,
    shortJobSurchargeApplied,
    addOnsSelected,
    perFootLow,
    perFootHigh,
    low: Math.round(billedFeet * perFootLow),
    high: Math.round(billedFeet * perFootHigh),
  };
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatUSD(amount: number): string {
  return usd.format(amount);
}
