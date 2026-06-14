// src/composables/useI18n.ts
import { ref } from 'vue'

const savedLocale = (localStorage.getItem('rect-annotator-locale') || 'zh') as 'zh' | 'en'
export const locale = ref<'zh' | 'en'>(savedLocale === 'en' ? 'en' : 'zh')

export function toggleLocale() {
  locale.value = locale.value === 'zh' ? 'en' : 'zh'
  localStorage.setItem('rect-annotator-locale', locale.value)
}

export const translations = {
  zh: {
    toolbar: {
      uploadImage: '📷 上传图片',
      selectMode: '🖱️ 选择',
      selectModeTooltip: '选择/移动/缩放',
      drawMode: '✏️ 绘制',
      drawModeTooltip: '绘制新标注框',
      deleteBox: '🗑️ 删除框',
      projectNamePlaceholder: '项目名称',
      boxCount: '{count} 个标注框',
      manageArchive: '💾 管理存档',
      downloadJson: '⬇️ 下载 JSON',
      importJson: '⬆️ 导入 JSON',
    },
    sidebar: {
      boxListTitle: '标注框列表',
      noBoxesEmptyHint: '暂无标注框，切换到绘制模式后拖拽添加',
      editTooltip: '编辑',
      deleteTooltip: '删除',
      styleEditorTitle: '样式编辑器',
      globalSlotTitle: '全局 Slot 吸附',
      slotAnchor: 'Slot 锚点',
      boxAnchor: 'Box 锚点',
      paddingX: 'PaddingX',
      paddingY: 'PaddingY',
      noSelectionHint: '请先选中一个标注框',
    },
    canvas: {
      uploadPrompt: '点击此处或拖拽图片上传',
      editContextMenu: '✏️ 编辑',
      deleteContextMenu: '🗑️ 删除',
    },
    editDialog: {
      title: '✏️ 编辑标注框',
      basicInfo: '基本信息',
      idReadOnly: 'ID（只读）',
      label: '标签',
      posSizeTitle: '位置与尺寸（自然像素）',
      x: 'X',
      y: 'Y',
      w: '宽度 W',
      h: '高度 H',
      slotAttTitle: 'Slot 吸附配置',
      overrideGlobal: '覆盖全局吸附样式',
      currentStatus: '当前：{status}',
      statusCustom: '自定义',
      statusGlobal: '跟随全局',
      slotAnchorLabel: 'Slot 锚点（slot上的点）',
      boxAnchorLabel: 'Box 锚点（对齐box上的点）',
      paddingXLabel: '水平偏移 paddingX (px)',
      paddingYLabel: '垂直偏移 paddingY (px)',
      previewAlign: '[{slot}] 对齐 box [{box}]',
      cancel: '取消',
      confirm: '确定',
    },
    idbDialog: {
      title: '💾 IDB 项目管理',
      saveCurrent: '保存当前项目',
      projectName: '项目名称',
      save: '保存',
      savedProjects: '已保存项目',
      noSavedProjects: '暂无已保存项目',
      load: '加载',
      delete: '删除',
      close: '关闭',
    },
    styleEditor: {
      presetStyle: '预设样式',
      borderSection: '边框 Border',
      borderCol: '颜色',
      borderWidth: '宽度 {width}px',
      borderStyle: '样式',
      borderRadius: '圆角 border-radius',
      backgroundSection: '背景 Background',
      bgCol: '颜色',
      bgOpacity: '不透明度 {opacity}%',
      outlineSection: '描边 Outline',
      outlineStyle: '样式',
      outlineCol: '颜色',
      outlineWidth: '宽度 {width}px',
      outlineOffset: '偏移 {offset}px',
    },
    messages: {
      untitledProject: '未命名项目',
      loaded: '已加载：{name}',
      pleaseUpload: '请先上传图片',
      imported: '已导入：{name}',
      importFailed: '导入失败',
      saved: '已保存：{name}',
    },
    presets: {
      // Style presets
      '红色实线': '红色实线',
      '蓝色虚线': '蓝色虚线',
      '绿色圆角': '绿色圆角',
      '黄色高亮': '黄色高亮',
      '紫色双线': '紫色双线',
      '白框描边': '白框描边',
      '青色点线': '青色点线',
      '橙色圆形': '橙色圆形',
      // Attachment presets
      '右上角外': '右上角外',
      '左上角外': '左上角外',
      '顶部外居中': '顶部外居中',
      '底部外居中': '底部外居中',
      '右侧外居中': '右侧外居中',
      '左侧外居中': '左侧外居中',
      '内部右上': '内部右上',
      '内部左上': '内部左上',
      '居中': '居中',
    }
  },
  en: {
    toolbar: {
      uploadImage: '📷 Upload Image',
      selectMode: '🖱️ Select',
      selectModeTooltip: 'Select/Move/Resize',
      drawMode: '✏️ Draw',
      drawModeTooltip: 'Draw new annotation box',
      deleteBox: '🗑️ Delete Box',
      projectNamePlaceholder: 'Project Name',
      boxCount: '{count} Box | {count} Boxes',
      manageArchive: '💾 Manage Archive',
      downloadJson: '⬇️ Download JSON',
      importJson: '⬆️ Import JSON',
    },
    sidebar: {
      boxListTitle: 'Annotation Box List',
      noBoxesEmptyHint: 'No annotation boxes. Switch to Draw mode and drag to add.',
      editTooltip: 'Edit',
      deleteTooltip: 'Delete',
      styleEditorTitle: 'Style Editor',
      globalSlotTitle: 'Global Slot Attachment',
      slotAnchor: 'Slot Anchor',
      boxAnchor: 'Box Anchor',
      paddingX: 'PaddingX',
      paddingY: 'PaddingY',
      noSelectionHint: 'Please select an annotation box first',
    },
    canvas: {
      uploadPrompt: 'Click here or drag an image to upload',
      editContextMenu: '✏️ Edit',
      deleteContextMenu: '🗑️ Delete',
    },
    editDialog: {
      title: '✏️ Edit Annotation Box',
      basicInfo: 'Basic Info',
      idReadOnly: 'ID (Read Only)',
      label: 'Label',
      posSizeTitle: 'Position & Size (Natural Pixels)',
      x: 'X',
      y: 'Y',
      w: 'Width W',
      h: 'Height H',
      slotAttTitle: 'Slot Attachment Config',
      overrideGlobal: 'Override Global Attachment Style',
      currentStatus: 'Current: {status}',
      statusCustom: 'Custom',
      statusGlobal: 'Follow Global',
      slotAnchorLabel: 'Slot Anchor (point on slot)',
      boxAnchorLabel: 'Box Anchor (point on box)',
      paddingXLabel: 'Horizontal Offset paddingX (px)',
      paddingYLabel: 'Vertical Offset paddingY (px)',
      previewAlign: '[{slot}] aligns to box [{box}]',
      cancel: 'Cancel',
      confirm: 'Confirm',
    },
    idbDialog: {
      title: '💾 IDB Project Management',
      saveCurrent: 'Save Current Project',
      projectName: 'Project Name',
      save: 'Save',
      savedProjects: 'Saved Projects',
      noSavedProjects: 'No saved projects',
      load: 'Load',
      delete: 'Delete',
      close: 'Close',
    },
    styleEditor: {
      presetStyle: 'Presets',
      borderSection: 'Border',
      borderCol: 'Color',
      borderWidth: 'Width {width}px',
      borderStyle: 'Style',
      borderRadius: 'Border Radius',
      backgroundSection: 'Background',
      bgCol: 'Color',
      bgOpacity: 'Opacity {opacity}%',
      outlineSection: 'Outline',
      outlineStyle: 'Style',
      outlineCol: 'Color',
      outlineWidth: 'Outline Width {width}px',
      outlineOffset: 'Outline Offset {offset}px',
    },
    messages: {
      untitledProject: 'Untitled Project',
      loaded: 'Loaded: {name}',
      pleaseUpload: 'Please upload an image first',
      imported: 'Imported: {name}',
      importFailed: 'Import failed',
      saved: 'Saved: {name}',
    },
    presets: {
      // Style presets
      '红色实线': 'Red Solid',
      '蓝色虚线': 'Blue Dashed',
      '绿色圆角': 'Green Rounded',
      '黄色高亮': 'Yellow Highlight',
      '紫色双线': 'Purple Double',
      '白框描边': 'White Outline',
      '青色点线': 'Cyan Dotted',
      '橙色圆形': 'Orange Circle',
      // Attachment presets
      '右上角外': 'Top-Right Out',
      '左上角外': 'Top-Left Out',
      '顶部外居中': 'Top Center Out',
      '底部外居中': 'Bottom Center Out',
      '右侧外居中': 'Right Center Out',
      '左侧外居中': 'Left Center Out',
      '内部右上': 'Top-Right In',
      '内部左上': 'Top-Left In',
      '居中': 'Center',
    }
  }
}

export function t(path: string, args?: Record<string, any>): string {
  const keys = path.split('.')
  let current: any = translations[locale.value]
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key]
    } else {
      return path
    }
  }
  if (typeof current !== 'string') {
    return path
  }
  let result = current
  if (args) {
    // Basic singular/plural replacement for boxCount
    if ('count' in args && result.includes('|')) {
      const parts = result.split('|')
      const count = Number(args.count)
      result = count === 1 ? parts[0].trim() : parts[1].trim()
    }
    for (const [key, value] of Object.entries(args)) {
      result = result.replace(new RegExp(`{${key}}`, 'g'), String(value))
    }
  }
  return result
}
