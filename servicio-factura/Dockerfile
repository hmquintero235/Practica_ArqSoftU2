# Etapa 1: Construcción
FROM node:26-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: Producción
FROM node:26-alpine AS production
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
# dist incluye el contrato de Prisma (src/prisma/contract.json)
COPY --from=builder /app/dist ./dist
# Se ejecuta con el usuario "node" (sin privilegios de root)
USER node
EXPOSE 3003
CMD ["npm", "run", "start:prod"]
