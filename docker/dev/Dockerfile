# ── Atlas App Dev Image (سبک) ─────────────────────────────────────────────────
# node_modules از core container از طریق named volume می‌آید.
# برای هر app جدید فقط همین Dockerfile استفاده می‌شود — بدون تغییر.
FROM atlas-core:dev

ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}

COPY docker/dev/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

ENTRYPOINT ["/entrypoint.sh"]
