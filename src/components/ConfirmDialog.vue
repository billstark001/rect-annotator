<!-- src/components/ConfirmDialog.vue -->
<template>
  <Teleport to="body">
    <div v-if="visible" class="dialog-backdrop" @click.self="$emit('cancel')">
      <div class="dialog" style="max-width:400px">
        <h2>{{ title }}</h2>
        <p class="confirm-message">{{ message }}</p>
        <div class="dialog-footer">
          <button @click="$emit('cancel')">{{ t('confirmDialog.cancel') }}</button>
          <button class="primary" @click="$emit('confirm')">{{ t('confirmDialog.confirm') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { t } from '../composables/useI18n'

defineProps<{
  visible: boolean
  title: string
  message: string
}>()

defineEmits<{
  'confirm': []
  'cancel': []
}>()
</script>

<style scoped>
.confirm-message {
  color: var(--text-color);
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 8px;
}
</style>