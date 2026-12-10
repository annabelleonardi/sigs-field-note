# 清深拾光 · SIGS Field-Note

**校园声音与场景炼金术 · Campus Sound & Scene Alchemist**

2026 清深创意季 · 交互创意设计大赛 · 常规交互创意赛道（主题三：无界·校园）

不是又一个校园相册 —— 照片的色彩决定和声，专业方向决定音色，你的回忆被谱写成一首有起承转合的乐曲。

Not another campus photo album: the photo's palette becomes the harmony, your major becomes the timbre, and your memories are composed into a piece with an emotional arc.

## 访问链接 / Access

- 主链接（中国大陆直连）: https://37n9hgddcwxflhka59n.traesite.cn
- 备用链接（国际网络 / VPN）: https://sigs-field-note.vercel.app

## 玩法 / How it works

1. 在「捕捉」页选择校园角落与专业方向、此刻心境，拍一张照片（或选择官方 preset）。
2. 照片色彩被实时分析为调式与 BPM，拖动照片如演奏乐器；炼成一张 1080×1440 声景明信片。
3. 每段记忆化作「记忆宫殿」手绘地图上的一座坐标；「聆听我的清深」把全部回忆按创作顺序谱成章节乐曲。

## 核心特性 / Features

- **联觉引擎** — 照片调色板 → 调式 / BPM / 和弦进行实时映射（`src/utils/synesthesia.ts`）
- **三层映射** — 照片定和声，专业定音色（5 类本地采样乐器），心境定记忆的天气（晨雾 / 落日 / 夜雨）
- **作曲引擎** — 每段记忆独立成章：主题乐句、答题、变奏与终止式（`src/utils/journey.ts`）
- **记忆宫殿** — 依据官方平面图手绘重绘的交互地图，10 个记忆地点（`src/components/CampusDiorama.tsx`）
- **明信片合成** — 同源 Canvas 离屏渲染 1080×1440 PNG，下载即归档（`src/utils/postcard.ts`）
- **本地优先** — 记忆存于浏览器本地，无账号墙；配额超限自动降级缩略图存储
- **可分享声景** — 每段记忆可生成携带声景的分享链接
- **iOS 音频加固** — 手势解锁 + 静音开关检测提示 + 媒体会话路由兜底

## 技术栈 / Stack

React 18 · TypeScript (strict) · Vite · Tailwind CSS 4 · Web Audio API · 本地 Canvas 合成，纯前端静态部署

## 运行 / Run

```bash
npm install
npm run dev     # 开发
npm run build   # 生产构建（tsc -b && vite build）
```

## 来源与致谢 / Credits

- 校园平面图：[清华大学深圳国际研究生院官方平面图](https://cview.sigs.tsinghua.edu.cn)（手绘重绘，非导航地图）
- 校园照片：[SIGS 官方图库](https://www.sigs.tsinghua.edu.cn/en/7453/list.htm)
- 乐器采样：GeneralUser GS soundfont，本地打包于 `public/samples/`（无 CDN 依赖，离线可演示）

## 未来计划 / Roadmap

- **跨专业的共同记忆** — 不同专业朋友的记忆并置演奏，汇成共享声景相册与二重奏
- **活动日志与声音月历** — 按月记录声音足迹，乐曲随记忆生长为学年交响
- **更多地点与乐器** — 持续扩充地标与家乡音色（五声音阶、深水氛围垫等）
- **可选云端同步** — 本地优先理念不变的前提下提供跨设备同步可选项
- **现场声与实况照片** — 环境声化作乐曲底色，Live Photos 让明信片"动"起来
