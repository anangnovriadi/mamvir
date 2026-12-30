# Caddy dengan dua situs statis: landing page (frontend) dan dashboard (admin-ui).
# Dibangun dari root repo: docker build -f docker/web.Dockerfile .

FROM node:24-alpine AS dashboard
WORKDIR /app
COPY admin-ui/package.json admin-ui/package-lock.json ./
RUN npm ci
COPY admin-ui/ .
ARG VITE_API_URL
ARG VITE_FRONTEND_URL
ARG VITE_WHATSAPP_NUMBER
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_API_URL=$VITE_API_URL \
    VITE_FRONTEND_URL=$VITE_FRONTEND_URL \
    VITE_WHATSAPP_NUMBER=$VITE_WHATSAPP_NUMBER \
    VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN npx vite build

FROM node:24-alpine AS landing
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
ARG VITE_ADMIN_URL
ENV VITE_ADMIN_URL=$VITE_ADMIN_URL
RUN npx vite build

FROM caddy:2-alpine
COPY --from=dashboard /app/dist /srv/app
COPY --from=landing /app/dist /srv/site
