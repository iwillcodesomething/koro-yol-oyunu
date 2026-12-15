# Çok aşamalı imaj: derleme aşamasında her şey kurulur, son imajda yalnızca
# derlenmiş sunucu (tek dosya), istemci dosyaları ve içerik kalır.
FROM node:22-alpine AS derleme
WORKDIR /uygulama
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/sunucu/package.json apps/sunucu/
COPY apps/istemci/package.json apps/istemci/
COPY packages/motor/package.json packages/motor/
COPY packages/protokol/package.json packages/protokol/
COPY packages/oda/package.json packages/oda/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:22-alpine
WORKDIR /uygulama
ENV NODE_ENV=production PORT=3000
COPY --from=derleme /uygulama/apps/sunucu/dist ./apps/sunucu/dist
COPY --from=derleme /uygulama/apps/istemci/dist ./apps/istemci/dist
COPY --from=derleme /uygulama/content ./content
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://localhost:${PORT}/saglik" || exit 1
CMD ["node", "apps/sunucu/dist/sunucu.mjs"]
