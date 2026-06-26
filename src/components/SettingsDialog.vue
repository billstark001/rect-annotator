<!-- src/components/SettingsDialog.vue -->
<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-backdrop" @click.self="$emit('close')">
      <div class="dialog settings-dialog">
        <h2>{{ t('settings.title') }}</h2>

        <div class="setting-row">
          <div class="setting-label">
            <span class="setting-icon">{{ theme === 'dark' ? '🌙' : '☀️' }}</span>
            <span>{{ t('settings.themeLabel') }}</span>
          </div>
          <div class="setting-control">
            <select :value="theme" @change="onThemeChange">
              <option value="dark">{{ t('settings.themeDark') }}</option>
              <option value="light">{{ t('settings.themeLight') }}</option>
            </select>
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-label">
            <span class="setting-icon">🌐</span>
            <span>{{ t('settings.localeLabel') }}</span>
          </div>
          <div class="setting-control">
            <select :value="locale" @change="onLocaleChange">
              <option value="zh">中文</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>

        <div class="dialog-footer">
          <button @click="$emit('close')">{{ t('settings.close') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { t, locale, setLocale } from '../composables/useI18n'
import { theme, setTheme } from '../composables/usePreferences'

defineProps<{ visible: boolean }>()
const emit = defineEmits<{ 'close': [] }>()

function onThemeChange(e: Event) {
  const val = (e.target as HTMLSelectElement).value
  if ((val === 'dark' || val === 'light') && val !== theme.value) {
    setTheme(val)
  }
}

function onLocaleChange(e: Event) {
  const val = (e.target as HTMLSelectElement).value
  if ((val === 'zh' || val === 'en') && val !== locale.value) {
    setLocale(val)
  }
}
</script>

<style scoped>
.settings-dialog {
  max-width: 440px;
}
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid var(--panel-border);
}
.setting-row:last-of-type {
  border-bottom: none;
}
.setting-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-color);
}
.setting-icon {
  font-size: 18px;
  width: 28px;
  text-align: center;
}
.setting-control select {
  min-width: 120px;
}
</style>
