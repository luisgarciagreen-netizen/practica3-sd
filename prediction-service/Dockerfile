FROM node:22-bookworm-slim
WORKDIR /app
# Sin version GPU de onnxruntime
ENV ONNXRUNTIME_NODE_INSTALL=skip
ENV ONNXRUNTIME_NODE_INSTALL_CUDA=skip
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3002
CMD ["node", "server.js"]
