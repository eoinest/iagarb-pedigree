# iagarb-pedigree

Kintraks CSV → IAGARB pedigree PDF.

- `apps/web` — TanStack Start app (client-side; nothing is uploaded)
- `packages/iagarb` — reusable conversion: `parseKinTrackCsv`, `buildPedigree`, `setAncestor`, `renderPedigreePdf`

```sh
pnpm i
pnpm dev        # http://localhost:3000
pnpm test
pnpm lint && pnpm fmt:check && pnpm typecheck
```
