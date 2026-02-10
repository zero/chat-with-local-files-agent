# Chat with Files Agent

一个基于 AI 的文件对话智能体，可以与本地文件"对话"，支持文件内容总结、脑图生成和数据可视化分析。

## 功能特性

- **多格式文件支持**: TXT, PDF, DOCX, PPTX, XLSX, CSV, SQLite 等
- **智能对话**: 基于 RAG 的文件内容问答
- **内容总结**: 自动生成文件摘要
- **脑图生成**: 将文件内容结构化为交互式脑图
- **数据分析**: 对数据文件生成统计分析和可视化图表 (柱状图/折线图/饼图/散点图/面积图)
- **多模型切换**: 通过 OpenRouter 支持 OpenAI, Anthropic, Google 等多个 LLM 提供商

## 技术栈

- **框架**: Next.js 16 (App Router + Turbopack)
- **AI**: LangChain.js + OpenRouter API
- **数据库**: LibSQL (SQLite 分支, 原生向量搜索)
- **UI**: shadcn/ui + Tailwind CSS v4
- **可视化**: Recharts (图表) + markmap (脑图)
- **语言**: TypeScript

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env.local
```

编辑 `.env.local` 填写你的 API Key:

- `OPENROUTER_API_KEY` - OpenRouter API Key ([获取](https://openrouter.ai/keys))
- `OPENAI_API_KEY` - OpenAI API Key (用于文本嵌入)

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 4. 构建生产版本

```bash
npm run build
npm start
```

## 使用方式

1. 通过左侧面板上传文件 (拖拽或点击)
2. 在聊天框中输入问题或指令
3. AI 会自动选择合适的工具来回答你的问题

### 支持的指令

| 指令 | 说明 |
|------|------|
| 总结文件内容 | 生成文件的 Markdown 摘要 |
| 生成脑图 | 将文件内容结构化为交互式脑图 |
| 分析数据 | 对 XLSX/CSV/SQLite 文件生成数据洞察和图表 |
| 搜索内容 | 在已上传文件中语义搜索 |

## 项目结构

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API 路由
│   │   ├── chat/          # 对话 API (流式)
│   │   ├── upload/        # 文件上传
│   │   └── files/         # 文件管理
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/                # shadcn/ui 组件
│   ├── chat/              # 聊天界面组件
│   ├── visualization/     # 图表/脑图可视化
│   └── markdown-renderer.tsx
├── lib/
│   ├── db.ts              # LibSQL 数据库
│   ├── vector-store.ts    # 向量存储
│   ├── llm.ts             # LLM 配置 (OpenRouter)
│   ├── agent.ts           # LangChain Agent
│   ├── loaders/           # 文件加载器
│   └── tools/             # Agent 工具集
├── hooks/
│   └── use-chat.ts        # Chat 状态管理
└── types/
    └── index.ts
```

## 环境变量

| 变量 | 必需 | 说明 |
|------|------|------|
| `OPENROUTER_API_KEY` | 是 | OpenRouter API Key |
| `DEFAULT_MODEL` | 否 | 默认模型 (默认 `openai/gpt-4o`) |
| `OPENAI_API_KEY` | 是 | OpenAI Key (用于 Embedding) |
| `EMBEDDING_BASE_URL` | 否 | Embedding API 地址 |
| `EMBEDDING_MODEL` | 否 | Embedding 模型 (默认 `text-embedding-3-small`) |

## License

ISC
