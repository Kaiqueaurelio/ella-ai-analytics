# Backend Rust da Ella Ribeiro — imagem enxuta para o Render (plano gratuito)
FROM rust:1-slim-bookworm AS build
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src ./src
RUN cargo build --release --locked && strip target/release/ella-ribeiro-backend

FROM debian:bookworm-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --no-create-home ella
WORKDIR /app
COPY --from=build /app/target/release/ella-ribeiro-backend /usr/local/bin/ella-ribeiro-backend
USER ella
ENV PORT=10000
EXPOSE 10000
CMD ["ella-ribeiro-backend"]
