# Official Node 24 LTS image; record its resolved digest before deployment.
ARG NODE_IMAGE=node:24-bookworm-slim
FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
COPY packages/contracts/package.json packages/contracts/package.json
RUN npm ci
COPY tsconfig.base.json ./
COPY client/ client/
COPY server/ server/
COPY packages/contracts/ packages/contracts/
COPY scripts/ scripts/
RUN npm run build && npx tsc -p scripts/tsconfig.json

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
COPY packages/contracts/package.json packages/contracts/package.json
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/server/migrations server/migrations
COPY --from=build /app/client/dist client/dist
COPY --from=build /app/packages/contracts/src packages/contracts/src
COPY --from=build /app/scripts/dist scripts/dist
USER node
EXPOSE 3000
CMD ["node", "server/dist/index.js"]
