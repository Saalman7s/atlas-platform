# Contributing

## Branch Naming

- `feat/T<task>-<description>` — new feature
- `fix/T<task>-<description>` — bug fix
- `chore/<description>` — maintenance

## Commit Format

```
type(scope): short description

feat(credits): add approval workflow
fix(auth): handle expired JWT
chore(deps): update prisma to 6.x
```

## PR Process

1. Branch from `main`
2. Run `pnpm lint` before push
3. PR title follows commit format
4. One reviewer required for merge
