FROM node:22-slim

WORKDIR /app

# Build tools for native better-sqlite3 if prebuild isn't available
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src
COPY scripts ./scripts

RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0
ENV PLUMB_DATA_DIR=/app/data

EXPOSE 3001

CMD ["node", "src/server.js"]
