# Dflash Personal Creation Space

这是个人展示网页的 Phase 1 工程框架，目前已完成 Phase 2 Step 2 基础视觉精修。

## 当前范围

- 固定四个一级入口：Entrance、Working、Thinking、ME。
- Entrance 是首页总览与分流页。
- Working、Thinking、ME 对应作品、文章与个人页面；Speaking 暂时在首页留白。
- 首页提供 30 秒快速理解路径，并只露出代表性预览。
- 独立页面分别承担成果证明、制作方式证明、能力形成证明和联系转化职责。
- 无构建依赖；项目长文由本地 Markdown 载入，请使用本地静态服务预览（例如 `python -m http.server 4173`）。
- 已加入响应式布局、键盘焦点、跳过链接和 `prefers-reduced-motion`。
- Phase 2 Step 1 已按 `lesmeufsdelindustrie.fr/videos-evenements` 参考方向建立基础美术：淡紫底板、白色胶囊导航、圆形轨道、蓝色 CTA、统一浅色卡片和深蓝 footer。
- Phase 2 Step 2 已完成字体层级、页面留白、卡片去噪、编号语义、禁用状态、缓存版本和移动端适配精修。

## 文件结构

```text
index.html
works/
  index.html
  wifi-clock/
    index.html
  fingerprint-lock/
    index.html
  lazy-switch/
    index.html
  jinx-blaster/
    index.html
  cs-c4/
    index.html
process/
  index.html
about/
  index.html
assets/
  styles.css
  app.js
  article.js
  projects/
content/
  wifi-clock.md
  fingerprint-lock.md
  lazy-switch.md
  jinx-blaster.md
  cs-c4.md
docs/
  phase-1-framework.md
  phase-2-step-1-style-system.md
```

## 下一阶段

当前项目原文已按分类接入，后续需要继续补齐：

- 原文中“（图片.jpg）”标记的缺失图片
- `Pasted image 20260720161853.png`、`Pasted image 20260722190250.png`、`Pasted image 20260722194441.png`
- 懒人开关的实际使用反馈与 FAQ
- WiFi 时钟最终成品图与外部存储器部分
- 指纹锁“升级 1：毕设要求”之后的迭代内容与缺失图片
- 金克斯手炮第二版尝试
- 公开联系方式、简历与 GitHub
