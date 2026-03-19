# Database

Schema: `prisma/schema.prisma`

## Models

| Model  | Description        |
|--------|--------------------|
| User   | کاربران سیستم       |
| Credit | تراکنش‌های اعتباری  |

## Enums

- `Role`: ADMIN, MANAGER, USER
- `CreditType`: INCOME, EXPENSE, TRANSFER
- `CreditStatus`: PENDING, APPROVED, REJECTED

## Commands

```bash
pnpm db:push      # apply schema to DB
pnpm db:generate  # regenerate Prisma client
pnpm db:seed      # seed initial data
pnpm db:studio    # open Prisma Studio
```
