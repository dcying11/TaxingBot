# 她行答疑助手（Next.js + Dify Streaming）

基于 Next.js + React + TypeScript + Tailwind CSS 的聊天式 Agent 网页前端。
当前版本通过 `POST /api/chat` 在服务端转发 Dify `chat-messages`（streaming），并支持多轮对话、流式输出和基础安全保护。

## 本地运行

```bash
npm install
cp .env.example .env.local
npm run dev
```

访问：`http://localhost:3000`

## 环境变量

`.env.example` 仅保留必需项：

```env
DIFY_API_KEY=
DIFY_BASE_URL=https://api.dify.ai/v1
```

说明：
- `DIFY_API_KEY` 只在服务端使用（`src/app/api/chat/route.ts`）。
- 前端不会直接调用 Dify，也不会读取该 Key。

## Vercel 部署步骤

1. 将项目推送到 GitHub/GitLab/Bitbucket。
2. 打开 Vercel，点击 `New Project` 并导入仓库。
3. Framework 选择 `Next.js`（通常自动识别）。
4. 在 Project Settings -> Environment Variables 添加：
   - `DIFY_API_KEY`
   - `DIFY_BASE_URL`（例如 `https://api.dify.ai/v1`）
5. 点击 Deploy。
6. 部署完成后，打开线上域名验证：
   - 首轮问答可返回
   - 多轮问答 `conversationId` 连续
   - 流式回复可边生成边显示

## 构建与运行验证

```bash
npm run lint
npm run build
```

当前仓库已通过以上检查。

## 部署检查清单

1. 代码已推送到远程仓库。
2. `.env.local` 没有提交到仓库。
3. `.env.example` 已提交并只包含变量名模板。
4. Vercel 项目中已配置 `DIFY_API_KEY` 和 `DIFY_BASE_URL`。
5. Vercel 构建日志无报错（`next build` 成功）。
6. 线上访问 `/chat` 正常加载。
7. 发送消息后 `/api/chat` 返回流式内容。
8. 服务器日志可看到 `/api/chat` 的开始、Dify 状态码、总耗时。

## 安全与稳定性说明

- 前端仅调用本站 `POST /api/chat`。
- `DIFY_API_KEY` 仅在服务端使用，未暴露到客户端代码。
- `message` 做了输入校验（类型、空值、长度上限）。
- 服务端含基础 IP 限流（内存版，生产建议换 Redis）。
- 服务端会过滤 `<think>/<thinking>` 内容，避免展示推理过程。
- 错误响应返回通用错误码，不回传内部异常堆栈。

## 生产建议（后续）

- 将内存限流升级为 Redis 限流（支持多实例）。
- 增加 WAF / 机器人防护（验证码或挑战）。
- 增加日志平台与告警（超时率、5xx 比例、响应时长）。
