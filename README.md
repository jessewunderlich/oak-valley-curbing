This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Site-specific notes

### Tests

`npm test` runs the unit tests with Node's built-in test runner (`node --test`). It runs the TypeScript files directly through Node's type stripping, so it needs Node 22.18 or newer and adds no dev dependencies. There is no CI in this repo; run it (and `npx tsc --noEmit`) before merging.

### Price estimator

The estimator widget is `app/Estimator.tsx`. All pricing rules and numbers live in `app/estimate.ts` as named constants (base $8 to $12 per foot, +$1/ft per option, 60 ft minimum, +$1/ft short-job charge under 100 ft). Change a number there and the page, the copy, and the tests' constants check will tell you what else to update.

### Reviews

The Reviews section is hidden until there is something real to show. It ships empty.

- To show a customer review, append an entry to `REVIEWS` in `app/reviews.ts` (author, text, optional rating 1 to 5, optional date). Only add reviews written by real customers who agreed to have them shown.
- To show a "Read our Google reviews" link, set `NEXT_PUBLIC_GOOGLE_BUSINESS_URL` to the https link to the Google Business Profile in Vercel (or paste it into `GOOGLE_BUSINESS_URL_FALLBACK` in `app/reviews.ts`), then redeploy.
- Rating and review structured data (`aggregateRating`) is only added to the page's JSON-LD when real rated reviews exist. Google requires review markup to reflect genuine, verifiable reviews and generally ignores self-served review markup for a business's own page, so do not expect star ratings in search results from it.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
