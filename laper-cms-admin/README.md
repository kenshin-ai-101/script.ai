# Laper-CMS-admin

官网 Landing、定价、博客、changelog 等内容站点（对应当前根站非 `/app` 部分）。

## 技术栈（目标）

- React 19
- Vite
- shadcn/ui
- 可选 headless CMS（当前内容为 `src/lib/changelog.ts` 等静态 TS）

## 迁移来源

- `src/app/[locale]/page.tsx` 及 pricing、features、blog、legal 等
- `src/components/HomePage.tsx`、`Header`、`Footer`、`MarketingShell` 等
- `public/` 静态资源

## 开发（待接入 Vite）

过渡期使用根目录 `npm run dev`。
