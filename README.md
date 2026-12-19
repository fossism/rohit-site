# rohit

Bun + Vite + TypeScript (strict, ESNext, DOM) with three.js.

## Scripts

```sh
bun run dev        # dev server on http://127.0.0.1:5178
bun run build      # typecheck + production build
bun run preview    # serve the build on http://127.0.0.1:5178
bun run typecheck  # tsc --noEmit
```

## Stack

- Vite (vanilla TS, `vite/client` types)
- three + @types/three
- Fonts: Space Grotesk Variable, IBM Plex Mono (@fontsource)
