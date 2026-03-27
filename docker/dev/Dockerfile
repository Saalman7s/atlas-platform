FROM etebar-app:latest

ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}

WORKDIR /app

COPY docker/dev/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

ENTRYPOINT ["/entrypoint.sh"]
