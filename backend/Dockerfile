# ---- Backend: Node.js + Express API ----
FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install production dependencies first (better layer caching)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy the source code (see .dockerignore: no node_modules, .env, uploads or logs)
COPY . .

# Folders for uploaded pictures and log files, owned by the unprivileged "node" user
RUN mkdir -p /app/uploads /app/logs && chown -R node:node /app/uploads /app/logs

USER node

EXPOSE 5000

# Health check against GET /health (also defined in docker-compose.yml)
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://127.0.0.1:5000/health || exit 1

CMD ["node", "server.js"]
