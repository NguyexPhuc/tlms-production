# Dependency Changelog

Only the security-related dependency path was upgraded. `npm audit fix --force` was not used.

| Package | Before | After | Reason |
| --- | ---: | ---: | --- |
| `next` | 16.4.3 | 16.5.1 | Resolve seven Next.js advisories while remaining on major 16 |
| `eslint-config-next` | 16.4.3 | 16.5.1 | Keep framework lint rules aligned with Next.js |
| `cross-spawn` | 7.0.6 | 7.1.2 | Resolve Windows command/argument injection advisories, including the 7.1.1 boundary |
| `typescript-eslint` | 8.72.1 nested | 8.75.0 hoisted | Resolve the vulnerable minimatch path without a broad major upgrade |
| `@typescript-eslint/*` | 8.72.1 nested | 8.75.0 hoisted | Keep the TypeScript ESLint family consistent |
| `minimatch` in TypeScript ESLint path | 10.2.6 | 11.0.13 | Resolve both minimatch advisories |

Unchanged direct compatibility anchors:

- `react` and `react-dom`: 19.3.1
- `typescript`: 6.0.3
- `eslint`: 9.39.5
- `axios`: 1.21.0 (not changed because it was outside this upgrade scope)

## Files changed for this security task

- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/next.config.js`
- `frontend/tests/production-ui.spec.ts` (test URL and evidence output isolation only)
- `docs/security_upgrade/*`

The worktree also contains the user's existing uncommitted TLMS changes copied for representative regression testing. Those existing changes are not part of this dependency changelog and must not be staged accidentally as part of a security-only commit.
