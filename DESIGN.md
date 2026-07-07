# DESIGN.md

## 品牌与视觉方向
- 项目名称：拔德敏腾 Badminton 羽毛球社交平台
- 气质：清新运动、活力社交、年轻健康
- 意象：夏日清晨的羽毛球场，阳光透过球网洒下浅绿色光影

## Design Tokens

### 色彩
- 主色：#6EE7B7（薄荷绿，描边/高亮）
- 功能按钮：#34D399（深翠绿，CTA）
- 背景：#F9FAFB（灰白）
- 正文：#6B7280（中灰）
- 警示红：#F87171（错误/拒绝）
- 卡片背景：#FFFFFF

### 段位配色（7档）
- 青铜 0-50：#CD7F32
- 白银 51-100：#C0C0C0
- 黄金 101-180：#FFD700
- 铂金 181-280：#E5E4E2
- 钻石 281-400：#B9F2FF
- 大师 401-600：#9B59B6
- 传奇 600+：#FF4500

### 圆角
- 卡片：rounded-2xl / rounded-3xl
- 按钮：rounded-xl / rounded-2xl
- 输入框：rounded-xl

### 动效
- 按钮点击：active:scale-95 transition-transform
- 页面切换：fade-in 200ms

### 字体
- 中文：系统默认（-apple-system, PingFang SC）

## 布局
- 移动端竖屏优先，max-width: 480px 居中
- 底部固定 Tab 导航，safe-area-inset-bottom 适配
- 卡片间距：gap-3 / gap-4

## 设计禁忌
- 不要使用深色背景
- 不要使用蓝紫色系
- 不要使用尖锐圆角（<xl）
- 不要使用复杂阴影，保持轻量
