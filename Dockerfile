# For hosting the store as a public website (Codespaces uses .devcontainer/ instead)
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y gnucobol3 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --chown=node:node . .
USER node
RUN mkdir -p bin && cobc -x -free -o bin/shop cobol/shop.cob
CMD ["node", "server.js"]
