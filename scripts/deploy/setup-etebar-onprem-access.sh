#!/usr/bin/env bash
#
# setup-etebar-onprem-access.sh
#
# اجرای این اسکریپت روی سیستم خودت (نه توسط ایجنت). یک کلید SSH اختصاصی
# برای دسترسی خودکار به سرور on-premise میزبان اپ etebar می‌سازد و با
# دسترسی SSH فعلی‌ات (پسورد) به authorized_keys سرور اضافه می‌کند.
# کلید خصوصی هرگز چاپ یا به جای دیگری فرستاده نمی‌شود.
#
# استفاده: bash setup-etebar-onprem-access.sh
#
# ⚠️ ۱۴۰۵/۰۶/۲۲: alias خروجی این اسکریپت از `etebar-onprem` به `tavonigas-local`
# تغییر نام داد (هم‌راستا با `tavonigas-remote` که از راه تونل وایرگارد وصل
# می‌شود). اگر `~/.ssh/config` از قبل بلوک «etebar on-premise» را دارد، این
# اسکریپت کاری نمی‌کند — رد می‌شود.
#
# ⚠️ ۱۴۰۵/۰۷/۰۵: هدف این اسکریپت (192.168.100.70) دیگر یک ماشین برمتال مستقل
# نیست — سرور تعاونی روی Proxmox بازچینش شد و این آدرس حالا LXC 201 `tavoni`
# روی نود pve1 است، هم‌نود با VM شخصی سعید (`forge`، جزئیات:
# docs/kalapix/deployment/ONPREM.md). خودِ IP و alias بی‌تغییرند.

set -euo pipefail

KEY_COMMENT="claude-agent@$(hostname)"
KEY_PATH="${HOME}/.ssh/claude_agent_ed25519"   # همان کلید مشترک لپ‌تاپ (pve1/pve2/lxc-services هم همینه)

HOST="atlas@192.168.100.70"
PORT="2082"

echo "== ساخت کلید (اگر از قبل نیست) =="
if [[ -f "${KEY_PATH}" ]]; then
  echo "کلید از قبل هست: ${KEY_PATH} — رد شد."
else
  ssh-keygen -t ed25519 -f "${KEY_PATH}" -C "${KEY_COMMENT}" -N ""
  echo "ساخته شد: ${KEY_PATH}"
fi

echo
echo "== افزودن کلید عمومی به سرور etebar on-premise (با پسورد فعلی‌ات) =="
ssh-copy-id -i "${KEY_PATH}.pub" -p "${PORT}" "${HOST}"

echo
echo "== افزودن alias به ~/.ssh/config =="
CONFIG_BLOCK="
# --- etebar on-premise (auto-added by setup-etebar-onprem-access.sh) ---
Host tavonigas-local
  HostName 192.168.100.70
  Port ${PORT}
  User atlas
  IdentityFile ${KEY_PATH}
  IdentitiesOnly yes
# --- end etebar on-premise block ---
"
SSH_CONFIG="${HOME}/.ssh/config"
if grep -q "etebar on-premise (auto-added" "${SSH_CONFIG}" 2>/dev/null; then
  echo "بلوک قبلاً در ${SSH_CONFIG} هست — رد شد."
else
  printf '%s\n' "${CONFIG_BLOCK}" >> "${SSH_CONFIG}"
  chmod 600 "${SSH_CONFIG}"
  echo "اضافه شد به ${SSH_CONFIG}"
fi

echo
echo "== باز کردن sudo بدون پسورد برای atlas (لازم برای مدیریت خودکار WireGuard/دیپلوی) =="
ssh -p "${PORT}" "${HOST}" '
  echo "atlas ALL=(ALL) NOPASSWD: ALL" | sudo tee /etc/sudoers.d/atlas-nopasswd >/dev/null &&
  sudo chmod 440 /etc/sudoers.d/atlas-nopasswd &&
  sudo visudo -c
'

echo
echo "تمام. حالا فقط بگو 'تست کن' — با 'ssh tavonigas-local' وصل می‌شویم."
