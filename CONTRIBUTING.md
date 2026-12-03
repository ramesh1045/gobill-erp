# Contributing

## Branches

```
your work ──push──▶ developer ──pull request + owner approval──▶ main
```

| Branch | Who writes to it | Rules |
|---|---|---|
| `developer` | Every team member, by direct push | CI runs on every push. No force-push, no deleting the branch |
| `main` | Nobody directly | Changes arrive only through a pull request from `developer`, approved by @ramesh1045, with CI passing |

`main` is what gets released. Never commit straight to it; GitHub will reject the push.

## Daily workflow

```bash
git checkout developer
git pull                       # always start from the latest developer
# ...make your change...
git add -A
git commit -m "dealer: add referral list filters"
git pull --rebase              # take teammates' pushes first
git push
```

Then open the **Actions** tab and check that the CI run for your push is green. If it is red, fix it before you do anything else: everyone else builds on `developer`.

If `git pull --rebase` reports a conflict, fix the files it lists, then `git add <file>` and `git rebase --continue`. Ask in the team chat if you are unsure which side to keep. Do not force-push `developer`.

## Releasing to main

When `developer` is ready for release, the owner (or someone they ask) opens a pull request **from `developer` into `main`**. It merges only after @ramesh1045 approves it and CI passes. If new commits are pushed to `developer` while the pull request is open, the approval is reset and it needs a fresh review.

## Before you push

- Frontend (`frontend/`): `npm run lint` and `npx tsc --noEmit` must pass.
- Backend (`backend/`): run `npm run check-schema` after any SQL change, and add schema changes as a new numbered file in `backend/src/migrations/`. Never edit a migration that is already on `developer`.
- Never commit `.env` files, database dumps, backups or uploaded files. Only `.env.example` files belong in git.

## Local setup

See [README.md](README.md). In short: PostgreSQL 15+, then `backend/` (`npm install`, copy `.env.example` to `.env`, `npm run migrate`, `npm run seed-dev-users -- "YourPass@123"`, `npm run dev`) and `frontend/` (`npm install` or `bun install`, `npm run dev`).
