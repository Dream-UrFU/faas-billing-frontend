# syntax=docker/dockerfile:1
# Образ фронтенда: сборка Vite и раздача статики через nginx на порту 80.
# API живёт на том же домене (/v1 проксирует Traefik), поэтому VITE_API_URL пустой.
# Демо без бэкенда на моках MSW: --build-arg VITE_API_MOCKS=true.

FROM node:24-alpine AS build
WORKDIR /app
# Сначала только зависимости: слой пересобирается, лишь когда меняется package-lock.json.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VITE_API_MOCKS=false
ARG VITE_API_URL=
ENV VITE_API_MOCKS=$VITE_API_MOCKS \
    VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.29-alpine
# SPA: любой неизвестный путь отдаёт index.html, маршруты разбирает React Router.
# Файлы из assets/ с хэшем в имени кэшируются навсегда, index.html — никогда.
COPY <<'EOF' /etc/nginx/conf.d/default.conf
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    location / {
        add_header Cache-Control "no-cache";
        try_files $uri $uri/ /index.html;
    }
}
EOF
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD wget -q --spider http://127.0.0.1/ || exit 1
