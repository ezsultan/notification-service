# Development Stage
FROM node:18-alpine AS development

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci --only=development

COPY . .

RUN npm run build

# Production Stage
FROM node:18-alpine AS production

WORKDIR /usr/src/app

RUN apk add --no-cache tini

COPY package*.json ./

RUN npm ci --only=production && npm cache clean --force

COPY --from=development /usr/src/app/dist ./dist
COPY --from=development /usr/src/app/templates ./templates

USER node

EXPOSE 3000

ENTRYPOINT ["/sbin/tini", "--"]

CMD ["node", "dist/main"]
