# Etebar Platform — Multi-App Monorepo

پلتفرم یکپارچه شامل:
- **Etebar**: سامانه کسر از حقوق
- **Payroll**: سامانه فیش حقوقی

## ساختار پروژه

```
core/
├── apps/
│   ├── etebar/      # سامانه کسر از حقوق
│   └── payroll/     # سامانه فیش حقوقی (در حال توسعه)
└── packages/        # ماژول‌های مشترک (در حال توسعه)
    ├── ui/
    ├── database/
    ├── auth/
    ├── config/
    └── types/
```

## دستورات

### Development
```bash
pnpm dev:etebar    # اجرای app اعتبار
pnpm dev:payroll   # اجرای app فیش حقوقی
```

### Build
```bash
pnpm build:etebar  # بیلد app اعتبار
pnpm build:all     # بیلد همه apps
```

## نیازمندی‌ها

- Node.js >= 18
- pnpm >= 8
- Docker & Docker Compose
