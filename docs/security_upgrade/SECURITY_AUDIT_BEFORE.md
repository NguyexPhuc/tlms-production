# Security Audit Before Upgrade

Audit date: 2026-12-14 (Asia/Saigon)

## Protected baseline

- Original checkout: `P:\tlms`
- Original branch: `main`
- Original commit: `66f1162dd03e87a946e44ef9d9ab2128d3283113`
- Security worktree: `P:\tlms-security-upgrade`
- Security branch: `security/nextjs-upgrade`
- The original checkout already contained uncommitted application and research work. It was not reset, cleaned, overwritten, committed, pushed, merged, or deployed.

## Dependency baseline

| Package | Version before | Role |
| --- | ---: | --- |
| `next` | 16.4.3 | Direct runtime dependency |
| `eslint-config-next` | 16.4.3 | Direct development dependency |
| `react` / `react-dom` | 19.3.1 | Direct runtime dependencies |
| `typescript` | 6.0.3 | Direct development dependency |
| `cross-spawn` | 7.0.6 | Indirect development dependency |
| `typescript-eslint` | 8.72.1 | Indirect development dependency |
| `minimatch` | 10.2.6 in the affected TypeScript ESLint chain | Indirect development dependency |

Node.js was `22.22.3`. This satisfies the Next.js 16.5.1 requirement of Node.js 20.9 or newer.

## Audit result before

`npm audit --package-lock-only --json` reported 9 vulnerable packages: 8 moderate and 1 critical. This count is a dependency-tree count, not a count of independent CVEs.

The direct Next.js dependency was affected by seven moderate advisories:

| Advisory | CVE | Affected Next.js 16 range | First patched 16.x |
| --- | --- | --- | --- |
| [GHSA-mfr8-8qww-v76h](https://github.com/advisories/GHSA-mfr8-8qww-v76h) | CVE-2026-119790 | 16.3.0 through 16.4.4 | 16.4.5 |
| [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8) | CVE-2026-119351 | 16.2.0 through 16.4.4 | 16.4.5 |
| [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) | CVE-2026-119347 | 16.0.0 through 16.4.4 | 16.4.5 |
| [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) | CVE-2026-119346 | 16.0.0 through 16.4.4 | 16.4.5 |
| [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385) | CVE-2026-119348 | 16.0.0 through 16.4.4 | 16.4.5 |
| [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj) | CVE-2026-119349 | 16.0.0 through 16.4.4 | 16.4.5 |
| [GHSA-vvgp-ww4w-46vf](https://github.com/advisories/GHSA-vvgp-ww4w-46vf) | CVE-2026-119350 | 16.4.0 through 16.4.4 | 16.4.5 |

The indirect toolchain also contained:

- `cross-spawn`: [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), and [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f). The last advisory requires 7.1.1 or newer.
- `minimatch`: [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4). The combined requirement is 11.0.8 or newer for the affected major line.

The raw baseline result is retained in `npm-audit-before.json`. An audit report is a useful signal, not proof that the whole application is secure.

## Duplicate and source checks

- No equivalent local branch, commit, or upgrade marker was found.
- Remotes were inspected but not modified.
- GitHub CLI was unavailable, so an authenticated open-PR duplicate check could not be completed.
- Official references: [Next.js security advisories](https://github.com/vercel/next.js/security/advisories) and [Next.js npm versions](https://www.npmjs.com/package/next?activeTab=versions).
