# Rollback Plan

No merge, push, deployment, or production database operation was performed.

## Before merge

The safest rollback is to stop using the separate worktree. The original checkout remains at:

- Path: `P:\tlms`
- Branch: `main`
- Commit: `66f1162dd03e87a946e44ef9d9ab2128d3283113`

Do not delete or reset that checkout because it contains user changes not committed before this task.

## If the security commit is later merged

1. Revert the security commit with `git revert <security-commit>`; do not use `git reset --hard` on a shared branch.
2. Reinstall exactly from the restored lockfile with `npm ci`.
3. Rebuild the frontend artifact.
4. Redeploy only the frontend artifact after the same smoke tests.
5. No database rollback or Alembic downgrade should be required because this upgrade adds no migration and changes no schema.

## Files to restore in a dependency-only rollback

- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/next.config.js`

The report and regression evidence may remain for audit history. Do not roll production back to Next.js 16.4.3 without documenting acceptance of the known advisories; prefer a different patched 16.x release if 16.5.1 itself causes a newly confirmed problem.
