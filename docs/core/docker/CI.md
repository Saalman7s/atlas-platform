# CI — gitea Actions روی runner ی forge (CORE-M99 کارت ۰۵)

مرجع کامل: `aatilis_ops/اسناد/فنی/سرور دفتر/HANDOFF.md` بلوک‌های
CORE-M95/M98/M99، و `docs/core/docker/DEPLOY_APP.md` §«The CI deploy key».

## چه کسی چه می‌کند

- `.gitea/workflows/ci.yml` — روی هر push به `main` و با `workflow_dispatch`.
  - job ی `quality`: checkout با `git clone` ساده روی `http://10.0.0.11:3000`
    (نه `actions/checkout` — ROOT_URL ی `paayegah.ir` و `192.168.2.9` از forge
    نمی‌رسند)، `pnpm install` با `NPM_REGISTRY=https://registry.npmjs.org/`
    (Nexus روی forge نیست)، Prisma generate، سپس `turbo run typecheck test`
    با فیلتر روی اپ‌های لمس‌شده (push) یا کل مخزن (`workflow_dispatch`،
    برای سنجش `ci/known-failures.txt`). کش pnpm/turbo روی
    `/data/docker-ci/ci-cache` ی خود runner.
  - job ی `build`: فقط روی push، فقط اپ‌هایی که هم در `docker/docker-bake.hcl`
    target دارند هم ردیف در `deploy/targets.yaml`. روی دیمن `docker-ci`
    (`/run/docker-ci.sock`) می‌سازد، **هرگز** `/var/run/docker.sock` ی prod.
    تگ فقط `:latest`؛ sha فقط در `LABEL org.opencontainers.image.revision`
    می‌رود. اگر push به `registry.aatilis.ir` از forge نرسد، image لوکال روی
    همان دیمن می‌ماند و در لاگ job روشن نوشته می‌شود.
  - job ی `deploy`: بعد از build سبز، `scripts/ci/deploy-built.sh <apps>` را
    روی همان دیمن docker-ci صدا می‌زند (`docker save` + ssh به هدف، نه pull).
- `.gitea/workflows/deploy.yml` — `workflow_dispatch` دستی با ورودی `apps`،
  برای redeploy ی اپ‌های ازپیش‌ساخته‌شده بی build دوباره؛ همان منطق skip/deploy.
- `ci/known-failures.txt` — تست‌ها/typecheck هایی که امروز روی main واقعاً
  قرمزند و CI نادیده می‌گیرد؛ «فقط کوچک می‌شود» (سربرگ فایل). هر شکست تازه‌ی
  بیرون از این فایل، job را قرمز می‌کند. `ci/check-known-failures.mjs` این
  فایل را با خروجی `turbo --summarize` می‌سنجد.

## Secret های گیتا (atlas-programming/atlas-platform → Settings → Actions → Secrets)

مقدارها را سعید می‌گذارد؛ تا آن زمان job ی deploy با پیام روشن skip می‌شود
(سبز، نه قرمز):

| نام | محتوا |
|---|---|
| `DEPLOY_SSH_KEY` | کلید خصوصی ed25519 ی محدود به `command=` که `scripts/deploy/atlas-deploy-ci` روی هر هدف می‌پذیرد (نگاه کنید `DEPLOY_APP.md`) |
| `DEPLOY_KNOWN_HOSTS` | خطوط `known_hosts` ی همان هدف‌ها — `StrictHostKeyChecking=yes` می‌ماند، این اسکریپت حدس نمی‌زند |

## ایمنی forge که باید پیش/پس هر اجرا سنجیده شود

`sudo iptables-save | grep -c DOCKER` باید همان عدد قبل بماند (سنجیده:
۲۵)؛ `sudo docker ps` ی prod فقط `registry` باید Up باشد؛
`https://kalapics.ir` و `https://ayeh.aaween.ir` باید ۳۰۷ بدهند؛ `/data` زیر
۸۰٪.
