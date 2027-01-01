FROM node:20-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Vite writes these into the bundle, so they are needed at build time.
ARG VITE_BACKEND_URL=http://localhost:3000
ARG VITE_PAYPAL_CLIENT_ID=
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL VITE_PAYPAL_CLIENT_ID=$VITE_PAYPAL_CLIENT_ID
RUN npm run build

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
