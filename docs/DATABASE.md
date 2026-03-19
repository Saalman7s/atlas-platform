# Database

Schema: `prisma/schema.prisma`  
All monetary values: `Decimal(15,0)` — Rials (no decimal)

## Models (12)

| Model              | Key Relations                          |
|--------------------|----------------------------------------|
| User               | → Organization                         |
| Organization       | → Users, Personnel, Credits, Contracts |
| Personnel          | → Organization, Credits, Installments  |
| Supplier           | → Credits, Ads, Contracts              |
| Credit             | → Personnel, Org, Supplier, User       |
| CreditTransaction  | → Credit                               |
| Installment        | → Credit (1:1), Personnel, Payments    |
| InstallmentPayment | → Installment                          |
| SupplierAd         | → Supplier                             |
| Contract           | → Organization?, Supplier?             |
| Expense            | → User?                                |
| ProfitReport       | (standalone, period = Jalali "1404/01")|

## Enums (9)

`Role` | `CreditStatus` | `InstallmentStatus` | `PaymentStatus`  
`ContractStatus` | `ContractType` | `OrganizationType`  
`TransactionType` | `ExpenseCategory`

## Notes

- `@@unique([nationalCode, organizationId])` on Personnel
- Indexes on: personnelId, organizationId, status, installmentId

## Commands

```bash
pnpm db:push      # apply schema (no migration history)
pnpm db:migrate   # create migration files
pnpm db:seed      # seed Persian sample data
pnpm db:studio    # Prisma Studio GUI
pnpm db:reset     # reset + re-seed
```
