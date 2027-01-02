FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY *.js *.css *.svg std678.pdf ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY --from=build /app/public ./public
COPY server.py ai_coach.py preview_login.py ./
ENV PRIVATE_PREVIEW=1
USER 65534
CMD ["sh","-c","exec python server.py ${PORT:-3000}"]
