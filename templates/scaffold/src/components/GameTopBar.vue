<script setup lang="ts">
defineEmits<{
  back: [];
  rules: [];
  settings: [];
}>();
</script>

<template>
  <header class="kit-top-bar">
    <button
      type="button"
      class="kit-top-bar-btn"
      data-testid="el-btn-back"
      aria-label="返回"
      @click="$emit('back')"
    >
      <svg class="kit-top-bar-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          d="M15 18l-6-6 6-6"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <button
      type="button"
      class="kit-top-bar-btn"
      data-testid="el-btn-rules"
      aria-label="规则说明"
      @click="$emit('rules')"
    >
      <svg class="kit-top-bar-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <button
      type="button"
      class="kit-top-bar-btn"
      data-testid="el-btn-settings"
      aria-label="设置"
      @click="$emit('settings')"
    >
      <svg class="kit-top-bar-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        />
        <path
          d="M19.4 13a7.8 7.8 0 0 0 .1-2l2-1.2-2-3.4-2.3.6a8 8 0 0 0-1.7-1L15 3h-4l-.5 2.9a8 8 0 0 0-1.7 1L6.5 6.4l-2 3.4L6.5 11a7.8 7.8 0 0 0 0 2l-2 1.2 2 3.4 2.3-.6a8 8 0 0 0 1.7 1L11 21h4l.5-2.9a8 8 0 0 0 1.7-1l2.3.6 2-3.4-2-1.3Z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </header>
</template>

<style scoped>
.kit-top-bar {
  display: flex;
  align-items: center;
  min-height: 44px;
  margin: 0 0 8px;
}
.kit-top-bar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--kit-text-primary);
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
}
.kit-top-bar-btn:active {
  background: var(--kit-bg-subtle);
}
.kit-top-bar-icon {
  display: block;
}
</style>
