FROM node:22-slim AS dev
WORKDIR /app
COPY package*.json ./
RUN npm install --no-audit --no-fund
COPY . .

FROM dev AS prod
ENV NODE_ENV=production
EXPOSE 3000
USER node
CMD ["npm", "start"]
