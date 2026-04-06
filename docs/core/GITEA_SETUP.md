# راهنمای اتصال Dev به Production از طریق Gitea

## پیش‌نیازها
- Gitea روی سرور نصب باشد (یا از gitea.com استفاده شود)
- Docker و Docker Compose روی سرور production باشد
- دسترسی SSH به سرور

## مرحله ۱: تنظیم Gitea Remote

```bash
# اضافه کردن Gitea به عنوان remote
git remote add gitea https://gitea.yourdomain.com/yourusername/atlas-platform.git

# یا push به هر دو remote با هم
git remote set-url --add --push origin https://gitea.yourdomain.com/yourusername/atlas-platform.git
git remote set-url --add --push origin https://github.com/yourusername/atlas-platform.git
```

## مرحله ۲: تنظیم Secrets در Gitea

در Gitea → Repository → Settings → Secrets این موارد را اضافه کنید:

| Secret | توضیح |
|--------|-------|
| `SSH_PRIVATE_KEY` | محتوای private key برای SSH به سرور |
| `DEPLOY_HOST` | IP یا hostname سرور production |
| `DEPLOY_USER` | نام کاربری SSH (مثلاً `deploy`) |
| `DEPLOY_PATH` | مسیر پروژه روی سرور (مثلاً `/opt/atlas-platform`) |

## مرحله ۳: آماده‌سازی سرور Production

```bash
# روی سرور:
# ۱. Clone پروژه
git clone https://gitea.yourdomain.com/yourusername/atlas-platform.git /opt/atlas-platform

# ۲. کپی و پر کردن env file
cp .env.production.example .env.production
nano .env.production  # مقادیر واقعی را وارد کنید

# ۳. اولین deploy دستی
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build

# ۴. تنظیم backup cron
bash scripts/setup-cron.sh
```

## مرحله ۴: SSH User برای Deploy

```bash
# روی سرور — ساخت user مجزا برای deploy
adduser --disabled-password deploy
usermod -aG docker deploy

# اضافه کردن public key به authorized_keys
mkdir -p /home/deploy/.ssh
echo "PUBLIC_KEY_HERE" >> /home/deploy/.ssh/authorized_keys
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh

# دادن دسترسی به پوشه پروژه
chown -R deploy:deploy /opt/atlas-platform
```

## نحوه کار Pipeline

```
git push → Gitea → Gitea Actions Runner → SSH به سرور →
  git pull → docker compose down → build → up -d → health check
```

## نکات مهم

- Gitea Actions Runner باید روی سرور یا VPS جداگانه نصب شود
- برای نصب Gitea Actions Runner: https://gitea.com/gitea/act_runner
- سرعت deploy با `--no-recreate` بیشتر است ولی ممکن است تغییرات اعمال نشود
- برای zero-downtime به load balancer نیاز است (در فاز بعدی)
