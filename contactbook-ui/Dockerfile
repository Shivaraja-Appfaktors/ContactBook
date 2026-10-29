# Build stage — install deps and produce the dist bundle
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Runtime stage — serve dist with nginx as non-root user
FROM nginxinc/nginx-unprivileged:alpine

# Switch to root briefly to place files and fix ownership, then drop back
USER root

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-entrypoint.sh /docker-entrypoint.sh

RUN chown -R nginx:nginx /usr/share/nginx/html \
    && chmod +x /docker-entrypoint.sh

USER nginx

EXPOSE 6482

ENTRYPOINT ["/docker-entrypoint.sh"]
