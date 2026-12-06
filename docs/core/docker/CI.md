# CI — gitea Actions روی runner ی forge (CORE-M99 کارت ۰۵)

مرجع کامل: `aatilis_ops/اسناد/فنی/سرور دفتر/HANDOFF.md` بلوک‌های
CORE-M95/M98/M99، و `docs/core/docker/DEPLOY_APP.md` §«The CI deploy key».

## چه کسی چه می‌کند

- `.gitea/workflows/ci.yml` — روی هر push به `main` و با `workflow_dispatch`.
  - job ی `quality`: checkout با `git clone` ساده روی `http://10.0.0.11:3000`
    (نه `actions/checkout` — ROOT_URL ی `paayegah.ir` و `192.168.2.9` از forge
    نمی‌رسند)، `pnpm install --ignore-scripts` از Verdaccio ی خود forge
    (`http://10.90.0.250:4873/` — CORE-M108؛ npmjs از forge نمی‌رسد، runflare اعتبار ندارد و
    Nexus ی دفتر از WG ترافیک سنگین WG می‌ساخت)، Prisma generate، سپس `turbo run typecheck test`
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

## آینه‌ی npm ی forge (Verdaccio، CORE-M108)

- کانتینر `verdaccio` (`verdaccio/verdaccio:6`) روی دیمن **docker-ci** (`/run/docker-ci.sock`)،
  شبکه‌ی `ci-net` با IP ثابت `10.90.0.250:4873`، `--restart unless-stopped`. بازسازی:
  `sudo /data/verdaccio/run.sh`. پیکربندی `/data/verdaccio/conf/config.yaml`، کش `/data/verdaccio/storage`.
- uplink فقط `https://hub.megan.ir/npm/` (از eth0 ی forge، **نه WG**)؛ `maxage: 6h` تا metadata
  کمتر دوباره گرفته شود؛ publish بسته (هیچ کاربر htpasswd و `max_users: -1`).
- job ها از ci-net و `docker buildx bake` (network=host) از میزبان به همین آدرس می‌رسند؛
  `NPM_REGISTRY` ی ci.yml به bake هم می‌رسد.
- `pnpm_config_minimum_release_age=0` در env ی ci.yml: پرچم `--config.minimum-release-age=0`
  در pnpm 11 اثر نداشت (run 294، `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`).
- checkout هر سه job از کش git ی `/data/docker-ci/ci-cache/git/atlas-platform.git` (bare، fetch ی
  main با توکن اجرا، بعد `clone --shared`): از WG فقط delta، نه ~۶۰۰MB درخت در هر job.
- `prisma generate` بی موتور محلی از `binaries.prisma.sh` می‌خواهد ⇒ گام Checkout ی quality
  `PRISMA_SCHEMA_ENGINE_BINARY`/`PRISMA_QUERY_ENGINE_LIBRARY` را به `.prisma-engines/` ی مخزن می‌دهد.
- سنجیده (۱۴۰۵/۰۹/۰۵): نصب سرد با کش خالی ۱۶٫۵ دقیقه (~۱٫۹G کش)، نصب گرم با store ی خالی ۳۵ ثانیه.

## ایمنی forge که باید پیش/پس هر اجرا سنجیده شود

`sudo iptables-save | grep -c DOCKER` باید همان عدد قبل بماند (سنجیده:
۲۵)؛ `sudo docker ps` ی prod فقط `registry` باید Up باشد؛
`https://kalapics.ir` و `https://ayeh.aaween.ir` باید ۳۰۷ بدهند؛ `/data` زیر
۸۰٪.


## پایگاه‌ها — runner و آینهٔ npm در هر جایگاه (دفتر / تعاونی / بنیاد)

پلن کامل: `aatilis_ops/اسناد/فنی/پلتفرم اطلس/1405-09-15-پلن-runner-در-هر-پایگاه.md`.
این‌جا فقط قرارداد، چون بقیهٔ CI به آن تکیه می‌کند.

هر پایگاه وقتی آمادهٔ CI است که **شش** چیز داشته باشد:

| # | مؤلفه | قرارداد |
|---|---|---|
| ۱ | Gitea | سازمان با دو مخزن `atlas-core` (هسته) و `atlas-platform` (اپ‌ها) |
| ۲ | runner | `act_runner` با label **`forge`**، ثبت در **سطح سازمان** (`repo_id=0`)، ظرفیت ۱ |
| ۳ | آینهٔ npm | Verdaccio با IP/پورت ثابت و در دسترس از شبکهٔ job؛ uplink محلی |
| ۴ | دیمن build | دیمن `docker-ci` جدا از prod؛ کش git در `/data/docker-ci/ci-cache/git/<repo>.git` |
| ۵ | submodule | secret `CORE_TOKEN` (`read:repository`) روی همان پایگاه — توکن خودِ ران فقط مخزن خودش را می‌بیند (run 324/326) |
| ۶ | مقصد deploy | رجیستری و مسیر deploy همان پایگاه |

مقدارهای پایگاه‌محور (`NPM_REGISTRY`، `GIT_HOST`، `GIT_URL_BASE`، `CORE_PATH`، `REGISTRY`، `GIT_SCHEME`)
از **secret های همان مخزن** می‌آیند تا همین `ci.yml` در هر پایگاه کار کند. این‌ها راز نیستند، ولی از secret
می‌آیند چون **act_runner v0.6.1 مقدار `vars.*` را به job نمی‌رساند** (run 8/10 بنیاد: `vars` خالی ⇒
نصب از `registry.npmjs.org` و شکست). اگر runner ارتقا یافت، می‌شود دوباره vars کرد — تا آن روز secret
تنها مکانیزم کارآمد است. `.gitmodules` نسبی است (`../atlas-core.git`) و CI هم URL ی هسته را صریح
می‌سازد، پس هیچ فورکی فایل جدا لازم ندارد.
وضعیت امروز (۱۴۰۵/۰۹/۱۵): **تعاونی** همهٔ شش مؤلفه را دارد (runner `forge` روی VM 210 / WG
`10.0.0.13`، آینه `10.90.0.250:4873`). **بنیاد** مؤلفه‌های ۱، ۲، ۳، ۵ را دارد (جزئیات در بخش
«پایگاه بنیاد» پایین)؛ دیمن `docker-ci` و رجیستری ی خودش را هنوز ندارد، پس `BUILD_ENABLED` در آن
تنظیم نشده و job های build/deploy رد می‌شوند (سبز). **دفتر** فعلاً فقط Gitea دارد؛ تا runner/آینه ی
خودش را نگیرد، CI ی آن روی runner ی تعاونی می‌رود.

`.gitmodules` اکنون **نسبی** است (`../atlas-core.git`) تا فورک هر پایگاه خودبه‌خود هسته ی همان
سازمان را بگیرد؛ CI هم URL ی هسته را از `vars.GIT_URL_BASE` + `vars.CORE_PATH` می‌سازد و توکن را
فقط با `insteadOf` تزریق می‌کند. یعنی هیچ هاردکدی از یک پایگاه در دیگری نمی‌ماند.

## deploy از pipeline — مسیر اصلی همه (CORE-M107، ۱۴۰۵/۰۹/۰۵)

تصمیم سعید: tech01 و دستیارهایش همه‌ی اپ‌ها را خودشان و **فقط از همین مسیر** deploy می‌کنند. sudo،
docker، شل prod، pve1 و `docker save`/`compose up` ی دستی در کار نیست.

| گام | کی | چطور |
|---|---|---|
| ۱. env ی تازه (اگر لازم) | توسعه‌دهنده، **پیش از** push | `printf %s "$VAL" \| ssh atlas-ops-<هدف> env-add <app> <KEY>` — فقط کلیدهای `deploy/env-allowlist.yaml`، فقط افزودن، بی خواندن. کلید تازه ⇒ اول همان فایل را در main بیفزا (CORE آن را با `install-deploy-ci.sh` نصب می‌کند) |
| ۲. ادغام و push | توسعه‌دهنده | روی `main` (قاعده‌ی `*` شاخه‌ی تازه روی origin نمی‌پذیرد؛ PR نیست). migration ها (`packages/core/database/prisma/**`) آزادند؛ `.gitea/workflows/**` و `infra/**` فقط Owners |
| ۳. CI | خودکار | quality (typecheck/test ی لمس‌شده‌ها، `ci/known-failures.txt`) ⇒ build ی اپ‌های لمس‌شده‌ای که در `docker/docker-bake.hcl` و `deploy/targets.yaml` هستند ⇒ `scripts/ci/deploy-built.sh` |
| ۴. deploy | خودکار | روی هر هدف `auto_deploy: true`: تگ rollback ⇒ بکاپ DB در `/var/backups/atlas-deploy/<app>` ⇒ up ⇒ migrate در entrypoint ⇒ health ⇒ برگشت خودکار به `:rollback` در شکست |
| ۵. پیگیری | توسعه‌دهنده | gitea ⇒ Actions، یا API با `~/.config/gitea/token` (`/api/v1/repos/atlas-programming/atlas-platform/actions/runs`)؛ prod: `ssh atlas-ops-<هدف> status <app>` و `logs <app> [N≤500]` |
| redeploy بی build | توسعه‌دهنده | `deploy.yml` با `workflow_dispatch` (ورودی `apps`) |

هدف‌ها (`deploy/targets.yaml`): cloud-server (payroll، ai-print، ai-print-api، aatilis-panel) ⇒ `atlas-ops-cloud`؛
kalapix (LXC 101) ⇒ `atlas-ops-office`؛ etebar و bazaar (LXC 201 ی تعاونی) ⇒ `atlas-ops-tavoni`
(از راه `ops-relay@forge` ‏= `scripts/deploy/atlas-ops-relay`، چون dev به 201 راه ندارد؛ دروازه‌ی واقعی
`atlas-deploy-ci --ops` روی خود هدف است). کلید: `~tech01/.ssh/atlas_ops_ed25519`، Host ها در `~tech01/.ssh/config`.
بیرون از pipeline: smart-org (systemd دفتر، کارت جدا)، vakil-yar/mizban/barname (هدف prod ندارند).
همیشه با CORE: restore ی DB، secret های Actions، پیکربندی سرورها.

## پایگاه بنیاد — آماده برای شروع کار تیم (۱۴۰۵/۰۹/۱۵)

راه‌اندازی انجام‌شده روی Gitea ی بنیاد (`https://git.bonyad-roshd.ir`، سازمان `bonyad-roshd`):

| مؤلفه | مقدار |
|---|---|
| مخازن | `bonyad-roshd/atlas-core`، `bonyad-roshd/atlas-platform` (خصوصی) |
| دسترسی | تیم `atlas-dev` با واحدهای `repo.code/actions/pulls/issues/releases` = **write**؛ اعضا: `Meysam`, `salman`, `sina` (+ `zeynali` در Owners) |
| `main` | محافظت‌شده: **push مستقیم ندارد** (`enable_push=false`)؛ هر شاخهٔ تازه آزاد است ⇒ هر نفر شاخهٔ خودش و PR |
| runner | کانتینر `act-runner-bonyad` روی **VM `node1-ai-ubuntu`** (8 هسته / 8GB — LXC `services` با ۱GB RAM در نصب پکیج‌ها OOM شد و gitea را هم انداخت؛ VM ستاره‌ست؟ نه، فقط منابع). label **`forge`**، سطح سازمان (`repo_id=0`)، ظرفیت ۱، `--restart always`، داده `~/act-runner`، کانفیگ `~/act-runner/config.yml` با `container.options: "--dns 1.1.1.1"` و `valid_volumes: ["**"]`. کش: `~/ci-cache` (روی VM) |
| npm | **مستقیم از `https://registry.npmjs.org/`**؛ `registry-1.docker.io` بسته است ولی `docker.arvancloud.ir` باز (همان image های CI). نکتهٔ مهم: DNS ی شبکه (Shecan: `178.22.122.101`/`185.51.200.1`) برای npmjs آی‌پی ی **پروکسی** می‌دهد و TLS می‌شکند (code 000، `tls=0`)؛ با `--dns 1.1.1.1` در کانتینر job نصب مستقیم ۲۰۰ می‌دهد. این در `container.options` ی runner تنظیم شده. آینهٔ `https://hub.megan.ir/npm/` به‌عنوان fallback کار می‌کند ولی تاربال‌هایش را با URL ی npmjs می‌دهد (`replaceRegistryHost` لازم) — به همین دلیل مستقیم ترجیح داده شد |
| secret های مخزن | روی هر دو مخزن: `NPM_REGISTRY=https://hub.megan.ir/npm/`، `GIT_HOST=git.bonyad-roshd.ir`، `GIT_SCHEME=https`؛ روی `atlas-platform` هم `GIT_URL_BASE=https://git.bonyad-roshd.ir/` و `CORE_PATH=bonyad-roshd/atlas-core` |
| secret | `CORE_TOKEN` روی `atlas-platform` (توکن `read:repository`)، چون `gitea.token` خودِ ران فقط مخزن خودش را می‌بیند |
| build/deploy | **خاموش** — در `ci.yml` شرط ی `gitea.repository_owner != 'bonyad-roshd'` است؛ gate ی `quality` اجرا می‌شود و build/deploy رد می‌شوند تا بنیاد دیمن `docker-ci` و رجیستری ی خودش را بگیرد (آن‌وقت هم این شرط و هم سوار کردن `/run/docker-ci.sock` را عوض می‌کنند) |

### جریان کار هر نفر (شاخهٔ شخصی → PR)

```bash
git clone --recurse-submodules https://git.bonyad-roshd.ir/bonyad-roshd/atlas-platform.git
cd atlas-platform
git switch -c feat/<login>/<topic>        # مثلاً feat/salman/print-invoice
# ... کار ...
git push -u origin feat/<login>/<topic>
# بعد: PR در گیتا از همین شاخه به main (main push مستقیم ندارد)
```

هسته جدا هم قابل کار است: `git clone https://git.bonyad-roshd.ir/bonyad-roshd/atlas-core.git`
(برای اپ‌ها لازم نیست؛ `packages/core` همان submodule است).

### هسته از بنیاد به دفتر (PR روی مخزن مرجع)

هستهٔ مرجع = مخزن دفتر (`atlas-programming/atlas-core`). بنیاد می‌تواند آزاد روی شاخه‌های خودش
کار کند؛ برای برگرداندن به مرجع، از سمت دفتر (که `git.bonyad-roshd.ir` را می‌بیند — سنجیده: ۲۰۰):

```bash
# روی کلون دفتر
git remote add bonyad https://git.bonyad-roshd.ir/bonyad-roshd/atlas-core.git
git fetch bonyad main
git switch -c sync/bonyad-<topic> bonyad/main   # یا cherry-pick ی commitهای دلخواه روی شاخهٔ خودت
git push -u origin sync/bonyad-<topic>          # ⇒ PR در گیتای دفتر
```

برعکسش (انتشار هستهٔ دفتر به بنیاد) با fast-forward ی `main` به `bonyad` انجام می‌شود؛ اگر بنیاد
روی `main` جلو رفته باشد، اول آن PR در دفتر ادغام می‌شود، بعد `main` دفتر به بنیاد می‌رود.

### سنجش سریع

```bash
# runner زنده است؟
ssh bonyad-roshd-services-remote 'docker logs --tail 5 act-runner-bonyad'
# vars و secret ها
curl -H "Authorization: token $T" https://git.bonyad-roshd.ir/api/v1/orgs/bonyad-roshd/actions/variables
# یک ران دستی (quality)
curl -X POST -H "Authorization: token $T" \
  https://git.bonyad-roshd.ir/api/v1/repos/bonyad-roshd/atlas-platform/actions/workflows/ci.yml/dispatches \
  -d '{"ref":"main"}'
```
