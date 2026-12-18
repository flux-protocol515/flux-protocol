# @flux/web

FLUX Protocol website (Next.js + React + three.js) with a HUD-style interface.

Run it from the repo root: `npm run dev:testnet` (http://localhost:3000).

## Pages

| Route           | Content                                                                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`             | Landing page: hero, how it works, principles, roadmap, call to action. Runs inside the immersive HUD layer (3D scene, preloader, custom cursor).            |
| `/app`          | Transfer form (Sui → Robinhood Chain). A quote request ends in **"No verified route yet"** until a provider passes verification; no quote is ever invented. |
| `/app/activity` | Transfer history (empty state for now) and a plain-language status guide.                                                                                   |

## Structure

| Folder                  | Content                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `components/ui`         | Reusable primitives (Button, Panel, Field, Badge, Notice, StepList, ...), each with its own CSS Module |
| `components/landing`    | Landing page sections                                                                                  |
| `components/app`        | App shell (sidebar, top bar) and feature components (`transfer`, `activity`)                           |
| `components/experience` | Immersive layer: HUD, 3D scene, preloader, cursor                                                      |
| `hooks`                 | Shared hooks (`useNow`, `useMediaQuery`, `useViewport`, ...)                                           |
| `lib/content`           | All user-facing copy                                                                                   |
| `styles`                | Design tokens, base reset, and the immersive layer stylesheet                                          |

Public env is read through `lib/public-env.ts`.

## Chain logos

- [Sui Symbol Ocean](https://commons.wikimedia.org/wiki/File:Sui_Symbol_Ocean.png) by Sui Foundation, resized for the transfer UI under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Robinhood Chain network logo](https://icons.llamao.fi/icons/chains/rsz_robinhood.jpg) via ChainList.

## Security

The web app holds no secrets and never talks to Supabase directly. All data comes from `apps/api` through
`NEXT_PUBLIC_API_URL`.

## Fonts

Typefaces load through `next/font/google` (self-hosted at build time): Share Tech Mono for labels and data, Tektur
for headings, and IBM Plex Sans for body text.
