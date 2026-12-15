# Imagen de la fábrica: node:22-slim + procps (StrykerJS necesita `ps` para gestionar sus procesos hijos).
FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends procps && rm -rf /var/lib/apt/lists/*
