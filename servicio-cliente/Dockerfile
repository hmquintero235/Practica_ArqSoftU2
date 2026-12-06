FROM oven/bun:1
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY . .
# Se ejecuta con el usuario "bun" (sin privilegios de root)
USER bun
EXPOSE 3001
CMD ["bun", "run", "index.ts"]
