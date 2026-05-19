# 💕 Mi55u · 情侣空间

> 一个专为情侣打造的温馨记录空间，支持照片、日记和清单管理，数据直接写入 GitHub 仓库，自动构建部署。

![GitHub Pages](https://img.shields.io/badge/Deployed%20on-GitHub%20Pages-blue)
![Made with Love](https://img.shields.io/badge/Made%20with-Love-red)

---

## ✨ 核心功能

### 📸 时光记忆
- **智能相册** - 按日期分组展示照片和视频
- **批量上传** - 支持多文件同时上传
- **四宫格布局** - 美观的照片墙展示
- **描述编辑** - 为每组照片添加个性化描述

### 📝 点点滴滴
- **Markdown 编辑器** - 支持富文本格式
- **时间轴浏览** - 男主女主分开展示
- **实时预览** - 所见即所得的编辑体验

### ✅ 记录清单
- **共同目标管理** - 情侣协作完成小目标
- **进度追踪** - 可视化完成度统计
- **状态标记** - 一键切换完成状态

### ⏱️ 实时计时
- **认识天数** - 实时计算相恋时长
- **纪念日倒计时** - 重要日期提醒
- **动态更新** - 每秒刷新显示

---

## 🛠 技术架构

### 前端技术栈
- **Next.js 14** - React 服务端渲染框架
- **TypeScript** - 类型安全的开发语言
- **Tailwind CSS** - 实用优先的样式方案
- **Framer Motion** - 流畅交互动画

### 数据处理
- **多模式存储** - 本地开发 / GitHub API / 静态回退
- **CDN 加速** - 支持自定义图片加速
- **自动同步** - 构建时数据同步机制

### 部署运维
- **GitHub Actions** - 自动化 CI/CD 流程
- **GitHub Pages** - 免费静态站点托管
- **子路径支持** - 完美适配仓库名作为路径前缀

---

## 📁 项目结构

```
love-space/
├── src/                    # 前端源码
│   ├── pages/              # Next.js 页面路由
│   │   ├── index.tsx       # 首页 - 计时器 & 概览
│   │   ├── album.tsx       # 相册页面（四宫格 + 照片墙）
│   │   ├── diary.tsx       # 日记页面（时间轴）
│   │   ├── todo.tsx        # 清单页面（进度追踪）
│   │   └── admin/          # 管理后台
│   │       ├── dashboard.tsx    # 控制台概览
│   │       ├── upload.tsx       # 文件上传
│   │       ├── files.tsx        # 文件管理
│   │       ├── diary.tsx        # 日记编辑
│   │       ├── todos.tsx        # 清单编辑
│   │       ├── info.tsx         # 信息设置
│   │       ├── settings.tsx     # 网站设置
│   │       ├── github.tsx       # GitHub 配置
│   │       ├── backup.tsx       # 备份管理
│   │       ├── security.tsx     # 安全设置
│   │       └── users.tsx        # 用户设置
│   ├── lib/                # 核心工具库
│   │   ├── data.ts         # 数据类型定义
│   │   ├── storage.ts      # 数据存储抽象层
│   │   ├── github.ts       # GitHub API 客户端
│   │   ├── auth.ts         # 权限认证逻辑
│   │   ├── paths.ts        # 路径处理工具
│   │   └── defaultConfig.ts # 默认配置文件
│   ├── components/         # UI 组件
│   │   ├── admin/AdminLayout.tsx
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   └── ...
│   └── styles/globals.css  # 全局样式
│
├── server-data/            # 运行时数据目录
│   ├── config.json         # 网站配置
│   ├── diaries.json        # 日记数据
│   ├── todos.json          # 清单数据
│   ├── memories.json       # 记忆数据
│   └── users.json          # 用户数据
│
├── public/                # 静态资源
│   ├── data/              # 构建时同步的静态数据
│   ├── icons/             # SVG 图标资源
│   ├── uploads/           # 上传文件存储
│   └── CNAME              # 自定义域名配置
│
├── scripts/               # 构建脚本
│   └── sync-data.js       # 数据同步脚本
│
├── .github/workflows/     # GitHub Actions 工作流
│   └── deploy.yml         # 自动部署配置
│
├── server.js              # 本地开发服务器
├── next.config.js         # Next.js 配置
├── package.json           # 项目依赖
└── README.md              # 项目文档
```

---

## 🚀 快速开始

### 本地开发环境

```bash
# 克隆项目
git clone <your-repo-url>
cd love-space

# 安装依赖
npm install

# 启动本地服务器（包含 API 路由）
node server.js

# 在另一个终端启动 Next.js 开发模式
npm run dev

# 访问 http://localhost:3000
```

### 生产环境构建

```bash
# 普通构建（适合 Vercel 等平台）
npm run build

# GitHub Pages 专用构建
npm run build:ghpages
```

---

## 💾 数据存储方案

### 模式一：本地开发模式（推荐开发）
- 运行 `node server.js` 提供本地 API 服务
- 数据读写 `server-data/` 目录中的 JSON 文件
- 文件上传到 `public/uploads/` 目录
- 无需配置，开箱即用

### 模式二：GitHub API 直写模式（推荐部署）
- 配置 GitHub Token 和仓库信息
- 通过 GitHub Contents API 直接读写仓库文件
- 自动提交到 `server-data/` 和 `public/uploads/` 目录
- 触发 Actions 重新构建部署

### 模式三：静态回退模式（无 API 时的备用方案）
- 数据从 `public/data/` 的静态 JSON 文件加载
- 构建时从 `server-data/` 同步到 `public/data/`
- 完全静态化，适合纯展示场景

---

## 🌐 部署指南

### GitHub Pages 部署

1. **推送代码到 main 分支**
   ```bash
   git add .
   git commit -m "feat: update features"
   git push origin main
   ```

2. **自动触发构建** - GitHub Actions 会自动检测并部署

3. **访问你的站点** - `https://<username>.github.io/<repo-name>`

### 自定义域名配置

1. 在 `public/CNAME` 文件中写入你的域名
2. 或在 GitHub 仓库 Settings → Pages 中设置
3. Actions 会自动识别并调整 basePath

### 手动触发部署

GitHub Actions 支持手动触发：

1. 进入 Actions 标签页
2. 点击 "Deploy to GitHub Pages" 工作流
3. 选择 "Run workflow"
4. 可选择指定 base_path（留空为自定义域名模式）

---

## 🔧 管理后台功能

| 路径 | 功能说明 |
|------|----------|
| `/admin/dashboard` | 📊 数据统计与概览 |
| `/admin/upload` | 📤 文件上传管理 |
| `/admin/files` | 🗂️ 文件资源管理（按年月日分组） |
| `/admin/diary` | ✍️ 日记内容编辑 |
| `/admin/todos` | ✅ 清单项目管理 |
| `/admin/info` | ℹ️ 基本信息设置（认识/相恋日期） |
| `/admin/settings` | ⚙️ 网站外观设置 |
| `/admin/users` | 👥 用户信息管理 |
| `/admin/github` | 🔗 GitHub API 配置 |
| `/admin/backup` | 💾 数据导入导出 |
| `/admin/security` | 🔒 密码修改 & CDN 配置 |

**登录方式**：
- **管理员**：访问 `/admin/`，默认密码：`love`
- **男主**：主页点击"文件"按钮，输入 GitHub Token
- **女主**：同上，使用相同 Token
- **游客**：无需登录，可查看所有内容

---

## 🎨 主题定制

### 颜色主题
- 主色调：`#2098ff`（蓝色）
- 辅助色：`#f16b4f`（橙色）
- 成功色：`#4caf50`（绿色）
- 危险色：`#fa5c7c`（粉色）

### 字体配置
- 标题字体：`'Noto Serif SC', serif`
- 正文字体：`'Noto Sans SC', sans-serif`
- 英文字体：`'Inter', sans-serif`

---

## 🤝 贡献指南

我们欢迎所有形式的贡献！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 打开 Pull Request

### 开发规范
- 遵循 ESLint 代码规范
- TypeScript 严格模式
- 组件命名使用 PascalCase
- 函数命名使用 camelCase

---

## 📄 许可证

本项目采用 [MIT 许可证](LICENSE) - 查看 LICENSE 文件了解详情。

---

## 🙏 致谢

- [Next.js](https://nextjs.org/) - 现代化 React 框架
- [Tailwind CSS](https://tailwindcss.com/) - 实用优先的 CSS 框架
- [Framer Motion](https://www.framer.com/motion/) - 流畅动画库
- 所有开源社区 contributors

---

<p align="center">
  <img src="https://img.shields.io/badge/Made%20with-Love-red" alt="Made with Love" />
  <img src="https://img.shields.io/badge/Deployed%20on-GitHub%20Pages-blue" alt="GitHub Pages" />
  <br>
  💕 为情侣打造的温馨空间 💕
</p>