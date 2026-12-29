# Dashboard Mamvir (Vite). Hasil build disajikan Caddy sebagai file statis.
# Alamat API dibakukan saat build: docker build --build-arg VITE_API_URL=https://api.domain.com/api admin-ui

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ARG VITE_FRONTEND_URL
ARG VITE_WHATSAPP_NUMBER
ENV VITE_API_URL=$VITE_API_URL \
    VITE_FRONTEND_URL=$VITE_FRONTEND_URL \
    VITE_WHATSAPP_NUMBER=$VITE_WHATSAPP_NUMBER
RUN npx vite build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv
