FROM mcr.microsoft.com/devcontainers/javascript-node:22-bookworm
# The image ships a Yarn apt source whose signing key can break "apt-get update"; it is not needed here
RUN rm -f /etc/apt/sources.list.d/yarn.list \
    && apt-get update \
    && apt-get install -y gnucobol3 \
    && rm -rf /var/lib/apt/lists/*
