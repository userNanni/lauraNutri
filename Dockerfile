FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@10.18.2 --activate
WORKDIR /repo

FROM base AS development-dependencies-env
COPY . /app
WORKDIR /app
RUN pnpm i

FROM base AS production-dependencies-env
COPY ./package.json /app/
WORKDIR /app
RUN pnpm i

FROM base AS build-env
COPY . /app/
COPY --from=development-dependencies-env /app/node_modules /app/node_modules
WORKDIR /app
RUN pnpm run build

FROM base
COPY ./package.json /app/
COPY --from=production-dependencies-env /app/node_modules /app/node_modules
COPY --from=build-env /app/build /app/build
WORKDIR /app
CMD ["pnpm", "run", "start"]