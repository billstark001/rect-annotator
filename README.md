# rect-annotator

An interactive image and slide annotation workbench built with **Vue 3** and **Vite**, designed specifically for slide presentation frameworks using front-end technologies (such as **Slidev**).

## 📌 Purpose

When building slides with front-end code (like Slidev), authors often need to highlight or label specific regions of an image or a slide canvas. rect-annotator provides a web-based, interactive workbench to draw bounding boxes, customize styles, and configure slot items (like text cards, tooltips, or custom HTML elements) that snap to box boundaries.

The workbench outputs a clean JSON configuration containing all annotation specifications. The companion `AnnotationViewer` component can then be integrated into slide projects to consume these configurations and render complex overlays dynamically for the audience.

---

## ✨ Features

- 🌐 **Settings Dialog**: Bilingual UI support for Chinese and English plus dark/light theme preferences, all managed from a single settings entry and persisted to `localStorage`.
- 🖱️ **Interactive Canvas**: Visually draw, move, scale, zoom in/out, reset to 100%, and auto-fit bounding boxes with 8-way resize handles. Switch between **draw mode** and **select mode**.
- 🎨 **Box Style Editor**: Customize border color, width, border style (dashed, double, dotted, etc.), border radius, background opacity, and outlines for each bounding box.
- 🏷️ **Label Style**: Independently configure label text color, font size, font weight, font family, background color/opacity, border radius, and padding.
- 🧩 **Dynamic Slot Snapping**: Align slot elements to any of the 9 anchor points on a bounding box (e.g., top-right-out, center, bottom-center-out) with pixel-level padding. Supports both global presets and per-box overrides.
- 🔄 **Undo / Redo (Command Pattern)**: Full command-based undo/redo stack. Supports keyboard shortcuts `Cmd/Ctrl+Z` (undo), `Cmd/Ctrl+Shift+Z` or `Cmd/Ctrl+Y` (redo). Drag/resize commits only on mouse release to avoid excessive history entries.
- 💾 **Save & Dirty State**: Save projects directly to IndexedDB (overwrites if opened from archive, otherwise prompts for a new entry). Unsaved changes are indicated by a badge and protected by `beforeunload`.
- 🗄️ **IndexedDB Archive Manager**: Browse, load, rename, and delete locally saved projects.
- ⬇️ **JSON / MsgPack Import & Export**: Export projects or the whole local archive as readable JSON or compact MsgPack. Import automatically detects `.json`, `.msgpack`, and `.mpk` files.
- 🎨 **Style Presets**: Manage built-in and user-defined style presets. Register, edit, and remove custom presets via IDB. Built-in presets are read-only.
- 🌗 **Complete Theme Coverage**: Dark/light theme variables are applied at the document level so dialogs, context menus, and other Teleport content follow the active theme.
- ⬆️ **Image Replacement**: Upload a new image at any time; dirty-state check warns before discarding changes.
- 📦 **Independent Component Bundling**: Separate library build outputs a lightweight, minified `AnnotationViewer` bundle (ESM and CommonJS) ready to be integrated into slide players. The viewer shares editor geometry helpers and falls back to `box.label` when no matching named slot is provided.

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

## 📎 嵌入导出的标注

在编辑器中导出项目 JSON 后，可以把导出的文件放进你的 Vue / Slidev 项目，并使用 `AnnotationViewer` 渲染已标注的矩形。导出的 JSON 已包含图片、矩形、全局吸附配置和单个矩形的吸附覆盖配置：

```vue
<script setup lang="ts">
import { AnnotationViewer } from './dist-lib/annotation-viewer.es.js'
import annotation from './annotations/example.json'
</script>

<template>
  <AnnotationViewer
    :image="annotation.imageDataUrl"
    :boxes="annotation.boxes"
    :global-attachment="annotation.globalSlotAttachment"
    :slot-attachments="annotation.slotAttachments"
  />
</template>
```

### Type Check

```bash
pnpm typecheck
```

---

## 🚀 GitHub Pages Deployment

This repository includes a pre-configured CI/CD workflow at `.github/workflows/deploy.yml`. Pushing code to the `main` branch automatically triggers the build and deploys the static editor app to GitHub Pages.

---

## 📁 Project Structure

```
src/
├── App.vue                         # Main application shell
├── main.ts                         # App entry point
├── viewer-entry.ts                 # Viewer library entry point
├── style.css                       # Global CSS + theme variables
├── components/
│   ├── AnnotationCanvas.vue        # Interactive canvas (draw, drag, resize)
│   ├── AnnotationViewer.vue        # Standalone viewer component (library build)
│   ├── EditDialog.vue              # Box and label style editor dialog
│   ├── IDBManagerDialog.vue        # IndexedDB archive manager
│   ├── SettingsDialog.vue          # Language and theme preferences
│   ├── StyleEditor.vue             # Style preset selector / editor
│   ├── StylePresetManagerDialog.vue # Manage custom style presets
│   └── ConfirmDialog.vue           # Confirm dialog for dirty-state checks
├── composables/
│   ├── useAnnotations.ts           # Core annotation state + command dispatch
│   ├── useCommandHistory.ts        # Command-pattern undo/redo engine
│   ├── useI18n.ts                  # Internationalization (zh-CN / en)
│   ├── useIDB.ts                   # IndexedDB persistence and JSON/MsgPack utilities
│   └── usePreferences.ts           # Theme preference and document-level theme sync
├── types/
│   └── annotation.ts               # TypeScript interfaces (Box, Style, LabelStyle, Slot, etc.)
├── constants/
│   ├── attachmentPresets.ts        # Slot attachment presets
│   └── stylePresets.ts             # Built-in and default style presets
└── utils/
    ├── annotationLayout.ts         # Shared geometry helpers (slot positioning, label CSS)
    └── color.ts                    # Color / border style CSS conversion
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut              | Action        |
|-----------------------|---------------|
| `Cmd/Ctrl + Z`        | Undo          |
| `Cmd/Ctrl + Shift + Z`| Redo          |
| `Cmd/Ctrl + Y`        | Redo          |
| `Cmd/Ctrl + S`        | Save          |
| `Delete` / `Backspace`| Delete selected box |
| `Escape`              | Deselect all  |
