<script setup lang="ts">
/**
 * 准备阶段头像菜单：查看面板 | 踢人（横向 + 分割线）。
 * 水平夹进本视口，避免左右座位撑出横向滚动；Preview 按 viewportId 隔离。
 */
import { computed, inject, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { PREVIEW_VIEWPORT_ID_KEY } from '@/composables/useGameView';
import {
  closeKickSheet,
  guardKick,
  installKickOutsideClose,
  isKickMenuForViewport,
  kickTarget,
  requestKick,
} from '@/lib/kick-player';
import { openPlayerPersonalPanel } from '@/lib/personal-panel';

const props = defineProps<{
  playerId: string;
  playerName: string;
  avatarUrl?: string;
  gender?: number;
  /** 已废弃：踢人只认语音房身份桥，本局 H5 房主无踢人权。保留兼容旧调用。 */
  selfIsHost?: boolean;
}>();

installKickOutsideClose();

const previewViewportId = inject(PREVIEW_VIEWPORT_ID_KEY, '');
const menuEl = ref<HTMLElement | null>(null);

const visible = computed(() => {
  const t = kickTarget.value;
  if (!t || t.id !== props.playerId) return false;
  return isKickMenuForViewport(t, previewViewportId);
});

const KICK_MENU_EDGE_PAD = 8;

function kickMenuClampRoot(el: HTMLElement): { left: number; right: number } {
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.documentElement) {
    const style = getComputedStyle(node);
    const ox = style.overflowX === 'visible' ? style.overflow : style.overflowX;
    if (ox === 'hidden' || ox === 'auto' || ox === 'scroll' || ox === 'clip') {
      const r = node.getBoundingClientRect();
      return { left: r.left, right: r.right };
    }
    node = node.parentElement;
  }
  const vv = window.visualViewport;
  if (vv) return { left: vv.offsetLeft, right: vv.offsetLeft + vv.width };
  return { left: 0, right: window.innerWidth };
}

function clampKickMenuPosition(el: HTMLElement): void {
  el.style.setProperty('--kick-shift', '0px');
  const rect = el.getBoundingClientRect();
  const root = kickMenuClampRoot(el);
  const minL = root.left + KICK_MENU_EDGE_PAD;
  const maxR = root.right - KICK_MENU_EDGE_PAD;
  let shift = 0;
  if (rect.left < minL) shift = minL - rect.left;
  if (rect.right + shift > maxR) shift = maxR - rect.right;
  if (rect.left + shift < minL) shift = minL - rect.left;
  el.style.setProperty('--kick-shift', `${Math.round(shift)}px`);
}

function onReclamp(): void {
  if (menuEl.value) clampKickMenuPosition(menuEl.value);
}

watch(visible, async (on) => {
  window.removeEventListener('resize', onReclamp);
  window.visualViewport?.removeEventListener('resize', onReclamp);
  window.visualViewport?.removeEventListener('scroll', onReclamp);
  if (!on) return;
  window.addEventListener('resize', onReclamp);
  window.visualViewport?.addEventListener('resize', onReclamp);
  window.visualViewport?.addEventListener('scroll', onReclamp);
  await nextTick();
  if (menuEl.value) clampKickMenuPosition(menuEl.value);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', onReclamp);
  window.visualViewport?.removeEventListener('resize', onReclamp);
  window.visualViewport?.removeEventListener('scroll', onReclamp);
});

function onViewPanel(): void {
  closeKickSheet();
  void openPlayerPersonalPanel({
    id: props.playerId,
    name: props.playerName,
    avatarUrl: props.avatarUrl,
    gender: props.gender,
  });
}

function onKickClick(): void {
  const id = props.playerId;
  const name = props.playerName;
  closeKickSheet();
  guardKick({
    name,
    selfIsHost: props.selfIsHost === true,
    onConfirm: () => requestKick(id),
  });
}
</script>

<template>
  <div
    v-if="visible"
    ref="menuEl"
    class="kit-kick-menu"
    data-testid="el-avatar-menu"
    @click.stop
  >
    <button
      type="button"
      class="kit-kick-menu-item"
      data-testid="el-btn-view-panel"
      @click="onViewPanel"
    >
      查看面板
    </button>
    <span class="kit-kick-menu-divider" aria-hidden="true" />
    <button
      type="button"
      class="kit-kick-menu-item"
      data-testid="el-btn-kick-player"
      @click="onKickClick"
    >
      踢人
    </button>
  </div>
</template>

<style scoped>
.kit-kick-menu {
  --kick-shift: 0px;
  position: absolute;
  left: 50%;
  bottom: 100%;
  z-index: 30;
  transform: translateX(calc(-50% + var(--kick-shift)));
  margin: 0 0 8px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: rgba(68, 68, 68, 1);
  color: rgba(255, 255, 255, 1);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: row;
  align-items: stretch;
}
.kit-kick-menu::after {
  content: '';
  position: absolute;
  left: calc(50% - var(--kick-shift));
  top: 100%;
  transform: translateX(-50%);
  border: 5px solid transparent;
  border-top-color: rgba(68, 68, 68, 1);
}
.kit-kick-menu-item {
  margin: 0;
  padding: 10px 14px;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 13px;
  font-weight: normal;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
}
.kit-kick-menu-divider {
  width: 1px;
  margin: 8px 0;
  background: rgba(255, 255, 255, 0.28);
  flex-shrink: 0;
}
</style>
