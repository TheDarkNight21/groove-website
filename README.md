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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## The home page's frames

The home page (`src/components/home/ScrollHome.tsx`) scrubs a pre-rendered turn of the can
with the scroll. Everything it draws comes from one folder, `public/frames/`:

| File | What |
|---|---|
| `turn/can_0001.webp` … `can_0120.webp` | One full turn, 3° a frame, 1600 px tall, pure white ground, identical light and framing |
| `turn-mobile/can_0001.webp` … `can_0060.webp` | 900 px tall. Optional: made from every second desktop frame when absent |
| `lid.webp` | The lid from straight above, square, the lid filling 90% of the picture |
| `ingredients/<id>.webp` | `peach`, `mango`, `pineapple`, `green-coffee-bean`. A missing one shows its label alone |
| `derived/` | Made by `npm run frames`: the can's silhouette, so the last screen's colour shows round it |

To swap in final frames: replace `public/frames/` (leave out `PLACEHOLDER.txt` and
`derived/`), then run `npm run frames`. It checks the folder against the spec, derives what
is missing, and writes `src/content/frames.manifest.json`; `npm test` then checks the page
against the files. `npm run placeholder-frames` renders the stand-in set from the can art
in `../can-design-miami-v2` with Blender.

Copy, the scroll lengths and the placeholder pH (never shown) are in
`src/content/scroll-home.ts`; the motion's arithmetic is `src/lib/scroll-home.ts`.
