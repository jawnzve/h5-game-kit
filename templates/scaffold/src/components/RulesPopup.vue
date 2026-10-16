<script setup lang="ts">
import { computed, inject, isRef, ref, watch } from 'vue';
import { TOAST_ROOT_KEY } from '@/lib/ui';

export interface RulePage {
  title: string;
  /** 纯文本。换行会保留。 */
  text: string;
}

const props = defineProps<{
  open: boolean;
  pages: RulePage[];
}>();

const emit = defineEmits<{
  close: [];
}>();

const pageIndex = ref(0);

watch(
  () => props.open,
  (open) => {
    if (open) pageIndex.value = 0;
  },
);

const page = computed(() => props.pages[pageIndex.value] ?? props.pages[0]);
const pageLabel = computed(() => `${pageIndex.value + 1}/${Math.max(props.pages.length, 1)}`);
const showPager = computed(() => props.pages.length > 1);

const toastRootInject = inject(TOAST_ROOT_KEY, null);
const toastRootEl = computed(() => {
  if (toastRootInject == null) return null;
  return isRef(toastRootInject) ? toastRootInject.value : toastRootInject;
});

function goPrev() {
  if (pageIndex.value > 0) pageIndex.value -= 1;
}

function goNext() {
  if (pageIndex.value < props.pages.length - 1) pageIndex.value += 1;
}
</script>

<template>
  <Teleport :to="toastRootEl || 'body'" :disabled="!toastRootEl">
    <div v-if="open" class="kit-rules-root" data-testid="el-rules-popup" @pointerdown.stop>
      <div class="kit-rules-backdrop" data-testid="el-rules-popup-backdrop" @click="emit('close')" />
      <div
        class="kit-rules-panel"
        role="dialog"
        aria-modal="true"
        data-testid="el-rules-popup-panel"
        @click.stop
      >
        <div class="kit-rules-header">
          <p class="kit-rules-title" data-testid="el-rules-popup-title">
            {{ page?.title }}
            <span v-if="showPager" class="kit-rules-page" data-testid="el-rules-page-indicator">{{ pageLabel }}</span>
          </p>
          <button
            type="button"
            class="kit-rules-close"
            data-testid="el-rules-popup-close"
            aria-label="关闭"
            @click="emit('close')"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M6 6 L18 18 M18 6 L6 18"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>
        <div class="kit-rules-body" data-testid="el-rules-popup-body">
          <p class="kit-rules-text">{{ page?.text }}</p>
        </div>
        <div v-if="showPager" class="kit-rules-pager">
          <button type="button" class="kit-rules-pager-btn" :disabled="pageIndex === 0" @click="goPrev">上一页</button>
          <button
            type="button"
            class="kit-rules-pager-btn"
            :disabled="pageIndex >= pages.length - 1"
            @click="goNext"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.kit-rules-root {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 40;
}
.kit-rules-backdrop {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: var(--kit-bg-overlay);
}
.kit-rules-panel {
  position: absolute;
  top: 48px;
  right: 16px;
  bottom: 48px;
  left: 16px;
  display: flex;
  flex-direction: column;
  padding: 16px;
  border-radius: 12px;
  background: var(--kit-rules-panel-bg, var(--kit-bg-app));
  color: var(--kit-text-primary);
}
.kit-rules-header {
  position: relative;
  min-height: 28px;
  margin: 0 0 12px;
}
.kit-rules-title {
  margin: 0 36px 0 0;
  font-size: 16px;
  font-weight: bold;
  line-height: 1.4;
}
.kit-rules-page {
  margin-left: 8px;
  font-size: 13px;
  font-weight: normal;
  color: var(--kit-text-muted);
}
.kit-rules-close {
  position: absolute;
  top: 0;
  right: 0;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--kit-text-primary);
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
}
.kit-rules-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
.kit-rules-text {
  margin: 0;
  font-size: 14px;
  font-weight: normal;
  line-height: 1.6;
  white-space: pre-wrap;
}
.kit-rules-pager {
  margin-top: 12px;
}
.kit-rules-pager-btn {
  min-height: 36px;
  margin: 0 8px 0 0;
  padding: 0 12px;
  border: 1px solid var(--kit-btn-border);
  border-radius: 8px;
  background: var(--kit-bg-subtle);
  color: var(--kit-text-primary);
  font-size: 14px;
  font-weight: normal;
  cursor: pointer;
  appearance: none;
}
.kit-rules-pager-btn:disabled {
  opacity: 0.4;
}
</style>
