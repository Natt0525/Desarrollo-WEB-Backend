FROM node:24.11.1-bookworm-slim AS dependencias
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencias AS compilacion
COPY . .
RUN npm run build

FROM node:24.11.1-bookworm-slim AS produccion
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY --from=dependencias /app/node_modules ./node_modules
COPY --from=compilacion /app/dist ./dist
RUN mkdir -p storage/public storage/private/ordenes && chown -R node:node /app
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
