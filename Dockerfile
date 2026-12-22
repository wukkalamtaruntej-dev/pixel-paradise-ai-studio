# Production Dockerfile with Node.js 22 and FFmpeg preinstalled
FROM node:22-bookworm-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

RUN mkdir -p /app/data/uploads /app/data/exports

EXPOSE 3000
CMD ["npm", "run", "start"]
