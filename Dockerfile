# ============================================================================
# 模块名: Dockerfile
# 作者: Campus Mall Team
# 创建日期: 2024-01-15
# 描述: 校园商城应用Docker镜像构建，使用多阶段构建优化镜像体积
# 使用方法: docker build -t campus-mall .
# ============================================================================

# ===== 第一阶段：依赖安装 =====
FROM node:20-alpine AS dependencies

# 设置工作目录
WORKDIR /app

# 安装编译工具（用于bcrypt等原生模块）
RUN sed -i 's#https://dl-cdn.alpinelinux.org/alpine#https://mirrors.aliyun.com/alpine#g' /etc/apk/repositories \
    && apk add --no-cache python3 make g++

# 使用国内 npm 镜像，降低国内服务器构建超时概率
RUN npm config set registry https://registry.npmmirror.com

# 复制依赖描述文件
COPY package*.json ./

# 安装生产依赖（使用--omit=dev则只安装生产依赖）
RUN npm ci --prefer-offline --no-audit --no-fund

# ===== 第二阶段：构建 =====
FROM node:20-alpine AS builder

# 设置工作目录
WORKDIR /app

# 复制已安装的依赖
COPY --from=dependencies /app/node_modules ./node_modules

# 复制项目源码
COPY . .

# 编译TypeScript
RUN npm run build

# ===== 第三阶段：生产运行 =====
FROM node:20-alpine AS production

# 设置元数据标签
LABEL maintainer="Campus Mall Team"
LABEL description="校园商城 - 基于Vendure的校园电商平台"
LABEL version="1.0.0"

# 设置环境变量
ENV NODE_ENV=production
ENV TZ=Asia/Shanghai

# 安装运行时依赖（如curl用于健康检查）
RUN sed -i 's#https://dl-cdn.alpinelinux.org/alpine#https://mirrors.aliyun.com/alpine#g' /etc/apk/repositories \
    && apk add --no-cache curl ca-certificates tzdata \
    && cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
    && echo "Asia/Shanghai" > /etc/timezone \
    && apk del tzdata

# 创建应用用户（安全最佳实践：不使用root运行）
RUN addgroup -g 1001 -S campus-mall \
    && adduser -S campus-mall -u 1001 -G campus-mall

# 设置工作目录
WORKDIR /app

# 创建必要目录并设置权限
RUN mkdir -p /app/static/assets /app/logs /app/dist \
    && chown -R campus-mall:campus-mall /app

# 复制已安装的依赖（仅生产依赖）
COPY --from=dependencies --chown=campus-mall:campus-mall /app/node_modules ./node_modules

# 复制编译后的文件
COPY --from=builder --chown=campus-mall:campus-mall /app/dist ./dist

# 复制静态资源
COPY --from=builder --chown=campus-mall:campus-mall /app/static ./static

# 复制配置文件
COPY --from=builder --chown=campus-mall:campus-mall /app/package.json ./
COPY --from=builder --chown=campus-mall:campus-mall /app/tsconfig.json ./

# 暴露端口
EXPOSE 3000 3001

# 切换到非root用户
USER campus-mall

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# 启动命令
CMD ["node", "dist/index.js"]

# ============================================================================
# 开发模式构建（可选）
# 使用方法: docker build --target development -t campus-mall:dev .
# ============================================================================
FROM node:20-alpine AS development

WORKDIR /app

RUN sed -i 's#https://dl-cdn.alpinelinux.org/alpine#https://mirrors.aliyun.com/alpine#g' /etc/apk/repositories \
    && apk add --no-cache python3 make g++ curl

# 安装ts-node等开发依赖
RUN npm config set registry https://registry.npmmirror.com \
    && npm install -g ts-node

COPY package*.json ./
RUN npm install --prefer-offline --no-audit --no-fund

COPY . .

EXPOSE 3000 3001

CMD ["npm", "run", "dev"]
