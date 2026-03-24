FROM node:22-bookworm

WORKDIR /app

COPY package.json pnpm-lock.yaml* ./
COPY node_modules ./node_modules
COPY prisma ./prisma/
RUN npx prisma generate

COPY docker/dev/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

ENTRYPOINT ["/entrypoint.sh"]
