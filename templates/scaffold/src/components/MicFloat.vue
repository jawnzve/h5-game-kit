<script setup lang="ts">
import { computed, ref } from 'vue';
import { toast } from '@/lib/ui';
import {
  bridgeMicAvailable,
  micEnabled,
  setMicEnabled,
  showMicSwitch,
  UPDATE_APP_FEATURE_TOAST,
} from '@/lib/bridge-capability';

const MIC_SIZE = 48;
const micPos = ref<{ x: number; y: number } | null>(null);
const micFloatStyle = computed(() => {
  if (!micPos.value) {
    return {
      right: 'var(--kit-shell-padding-right)',
      bottom: 'calc(var(--kit-shell-padding-bottom) + 80px)',
    };
  }
  return { left: `${micPos.value.x}px`, top: `${micPos.value.y}px` };
});

let micDrag: {
  id: number;
  sx: number;
  sy: number;
  ox: number;
  oy: number;
  moved: boolean;
} | null = null;
let micSuppressClick = false;

function micBounds(el: HTMLElement) {
  const parent = el.offsetParent instanceof HTMLElement ? el.offsetParent : el.parentElement;
  const rect = parent?.getBoundingClientRect();
  return {
    width: rect?.width ?? window.innerWidth,
    height: rect?.height ?? window.innerHeight,
    left: rect?.left ?? 0,
    top: rect?.top ?? 0,
  };
}

function onPointerDown(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement;
  const box = micBounds(el);
  const rect = el.getBoundingClientRect();
  const ox = rect.left - box.left;
  const oy = rect.top - box.top;
  micPos.value = { x: ox, y: oy };
  micDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox, oy, moved: false };
  el.setPointerCapture(e.pointerId);
}

function onPointerMove(e: PointerEvent) {
  if (!micDrag || e.pointerId !== micDrag.id) return;
  const dx = e.clientX - micDrag.sx;
  const dy = e.clientY - micDrag.sy;
  if (dx * dx + dy * dy > 36) micDrag.moved = true;
  const box = micBounds(e.currentTarget as HTMLElement);
  const maxX = Math.max(0, box.width - MIC_SIZE);
  const maxY = Math.max(0, box.height - MIC_SIZE);
  micPos.value = {
    x: Math.min(maxX, Math.max(0, micDrag.ox + dx)),
    y: Math.min(maxY, Math.max(0, micDrag.oy + dy)),
  };
}

function onPointerUp(e: PointerEvent) {
  if (!micDrag || e.pointerId !== micDrag.id) return;
  if (micDrag.moved) micSuppressClick = true;
  micDrag = null;
}

function onClick() {
  if (micSuppressClick) {
    micSuppressClick = false;
    return;
  }
  if (!bridgeMicAvailable.value) {
    toast(UPDATE_APP_FEATURE_TOAST, 'error');
    return;
  }
  void setMicEnabled(!micEnabled.value);
}
</script>

<template>
  <button
    v-if="showMicSwitch"
    type="button"
    class="mic-float"
    data-testid="el-btn-mic"
    :style="micFloatStyle"
    :aria-label="micEnabled ? '关闭麦克风' : '开启麦克风'"
    :aria-pressed="micEnabled"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @click="onClick"
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M6 11a6 6 0 0 0 12 0" />
      <path d="M12 17v3" />
      <path d="M8 21h8" />
      <path v-if="!micEnabled" d="M4 4l16 16" />
    </svg>
  </button>
</template>

<style scoped>
.mic-float {
  position: absolute;
  z-index: 20;
  display: block;
  width: 48px;
  height: 48px;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  border: 2px solid var(--kit-text-primary);
  border-radius: 50%;
  background: var(--kit-bg-app);
  color: var(--kit-text-primary);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  cursor: grab;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
  appearance: none;
}
.mic-float svg {
  display: block;
  margin: 11px auto 0;
}
</style>
