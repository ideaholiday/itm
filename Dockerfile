# Production server
FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production

# Copy package files and install production deps only
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy pre-built frontend from local dist/
COPY dist ./dist

# Copy server and source files needed at runtime
COPY server.ts ./
COPY tsconfig.json ./
COPY types.ts ./
COPY constants.ts ./
COPY metadata.json ./

# Copy directories needed at runtime
COPY services/ ./services/
COPY utils/ ./utils/
COPY functions/ ./functions/

# Start the server
CMD ["npx", "tsx", "server.ts"]
