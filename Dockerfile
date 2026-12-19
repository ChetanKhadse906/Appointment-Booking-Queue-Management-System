# Production Dockerfile for CareFlow AI Backend on Google Cloud Run
FROM node:20-alpine AS production

# Set working directory inside container
WORKDIR /app

# Copy server package definitions
COPY server/package*.json ./

# Install only production dependencies
RUN npm ci --only=production --no-audit

# Copy backend source code
COPY server/src ./src

# Cloud Run defaults: port 8080, production environment
ENV PORT=8080
ENV HOST=0.0.0.0
ENV NODE_ENV=production

# Cloud Run listens on PORT
EXPOSE 8080

# Start server
CMD ["node", "src/server.js"]
