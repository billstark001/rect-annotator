// src/composables/usePreferences.ts
import { ref, watch } from 'vue'

const savedTheme = (localStorage.getItem('rect-annotator-theme') || 'dark') as 'dark' | 'light'
export const theme = ref<'dark' | 'light'>(savedTheme === 'light' ? 'light' : 'dark')

/** 同步 data-theme 到 document.documentElement（让 Teleport 组件也能继承变量） */
function syncThemeToDoc(t: 'dark' | 'light') {
  document.documentElement.setAttribute('data-theme', t)
  document.body?.setAttribute('data-theme', t)
}

// 初始同步
syncThemeToDoc(theme.value)

export function toggleTheme() {
  setTheme(theme.value === 'dark' ? 'light' : 'dark')
}

export function setTheme(nextTheme: 'dark' | 'light') {
  theme.value = nextTheme
  localStorage.setItem('rect-annotator-theme', nextTheme)
}

// 监听主题变化自动同步
watch(theme, (val) => {
  syncThemeToDoc(val)
})

// 语言 toggle 由 useI18n 提供，这里只做 re-export 方便统一入口
export { toggleLocale, setLocale, locale } from './useI18n'
