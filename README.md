# rect-annotator

An interactive image and slide annotation workbench built with Vue 3 and Vite, designed specifically for slide presentation frameworks using front-end technologies (such as **Slidev**).

## 📌 Purpose

When building slides with front-end code (like Slidev), authors often need to highlight or label specific regions of an image or a slide canvas. rect-annotator provides a web-based, interactive workbench to draw bounding boxes, customize styles, and configure slot items (like text cards, tooltips, or custom HTML elements) that snap to box boundaries.

The workbench outputs a clean JSON configuration containing all annotation specifications. The companion `AnnotationViewer` component can then be integrated into slide projects to consume these configurations and render complex overlays dynamically for the audience.

---

## ✨ Features

- 🌐 **Internationalization**: Bilingual UI support for Chinese and English, saving preferences to `localStorage`.
- 🖱️ **Interactive Canvas**: Visually draw, move, and scale bounding boxes with 8-way handles.
- 🎨 **Style Editor**: Customize the border color, width, border style (dashed, double, dotted, etc.), border radius, background opacity, and outlines of the selected bounding box.
- 🔌 **Dynamic Slot Snapping**: Align slot elements to any of the 9 anchor points on a bounding box (e.g., top-right-out, center, bottom-center-out) with pixel-level padding. Supports both global presets and per-box overrides.
- 💾 **IndexedDB Archive Manager**: Save work progress locally in the browser and reload projects at any time.
- ⬇️ **JSON Import & Export**: Export the project as a JSON file, or import existing JSON configurations to continue editing.
- 📦 **Independent Component Bundling**: Separate library build outputs a lightweight, minified `AnnotationViewer` bundle (ESM and CommonJS) ready to be integrated into slide players.

---

## 🛠️ Local Development & Commands

### Install Dependencies

```bash
pnpm install
```

### Start Development Server

```bash
pnpm dev
```

### Build Main Application

Builds the full editor application to `dist/` for production deployment.

```bash
pnpm build
```

### Build AnnotationViewer Library

Bundles and minifies the standalone `AnnotationViewer` component into `dist-lib/` in ESM (`.es.js`) and CommonJS (`.cjs.js`) formats.

```bash
pnpm build:lib
```

---

## 🚀 GitHub Pages Deployment

This repository includes a pre-configured CI/CD workflow at `.github/workflows/deploy.yml`. Pushing code to the `main` branch automatically triggers the build and deploys the static editor app to GitHub Pages.
