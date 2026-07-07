# 拔德敏腾 Badminton 羽毛球社交平台

## 项目概览
移动端羽毛球社交平台，支持手机号直登、约球交友、对局记录、积分排行榜。

## 技术栈
- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI**: shadcn/ui + Tailwind CSS 4
- **Database**: Supabase (PostgreSQL)
- **Storage**: S3 兼容对象存储 (coze-coding-dev-sdk)

## 目录结构
```
src/
├── app/
│   ├── (tabs)/           # Tab 页面组（带底部导航）
│   │   ├── layout.tsx    # Tab 布局（底部导航）
│   │   ├── home/         # Tab1 首页
│   │   ├── games/        # Tab2 对战记录
│   │   ├── leaderboard/  # Tab3 排行榜
│   │   └── profile/      # Tab4 个人中心
│   ├── api/              # API 路由
│   │   ├── auth/login/   # 手机号登录
│   │   ├── auth/register/# 新用户注册
│   │   ├── users/        # 用户 CRUD
│   │   ├── friends/      # 好友管理
│   │   ├── games/        # 对局记录
│   │   ├── invites/      # 约球邀请
│   │   ├── leaderboard/  # 排行榜
│   │   ├── recommend/    # 推荐球友
│   │   └── upload/       # 图片上传
│   ├── login/            # 登录页
│   ├── layout.tsx        # 根布局
│   └── page.tsx          # 根页面（重定向）
├── lib/
│   └── types.ts          # 类型定义 + 段位计算
└── storage/database/     # Supabase 客户端 + Schema
```

## 数据库表
- `users` - 用户表（手机号、昵称、球龄、打法、积分等）
- `friend` - 好友表（双向好友关系）
- `game_record` - 对局邀约表（约球、比分、星级、图片等）

## 核心逻辑
- 登录：11位手机号直登，无验证码，新用户弹窗注册
- 积分：胜利+10，失败-5，最低0分
- 段位：青铜(0-50)→白银(51-100)→黄金(101-180)→铂金(181-280)→钻石(281-400)→大师(401-600)→传奇(600+)
- 约球：发起邀约→对方首页红点提醒→接受/拒绝

## 开发命令
- `pnpm dev` - 启动开发服务
- `pnpm build` - 构建生产版本
- `pnpm ts-check` - TypeScript 类型检查
- `pnpm lint` - ESLint 检查
