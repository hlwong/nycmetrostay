FROM golang:1.26 AS build
WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 go build -o /nycmetrostay .

FROM debian:stable-slim
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates sqlite3 curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /nycmetrostay /usr/local/bin/nycmetrostay

EXPOSE 8080

CMD ["nycmetrostay"]
