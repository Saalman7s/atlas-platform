# ── Atlas App Dev Image (سبک) ─────────────────────────────────────────────────
# node_modules از core container از طریق named volume می‌آید.
# برای هر app جدید فقط همین Dockerfile استفاده می‌شود — بدون تغییر.
FROM atlas-core:dev

ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}

COPY docker/dev/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# دایرکتوری عمومی برای فایل‌های آپلودی apps (مثل عکس مددجو در mizban)؛ mount شدن یک named
# volume روی زیرشاخه‌ای از این مسیر نیاز به مالکیت از پیش برای کاربر غیر-root کانتینر دارد.
RUN mkdir -p /app/uploads && chown -R 1000:1000 /app/uploads

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

ENTRYPOINT ["/entrypoint.sh"]
