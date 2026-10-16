<script setup lang="ts">
import { guardKick, kickTarget, requestKick, closeKickSheet } from '@/lib/kick-player';

const props = defineProps<{
  playerId: string;
  playerName: string;
  /** 本局游戏房主。语音房房主/管理员由桥探测，不用传。 */
  selfIsHost?: boolean;
}>();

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
  <button
    v-if="kickTarget?.id === playerId"
    type="button"
    class="kit-kick-menu"
    data-testid="el-btn-kick-player"
    @click.stop="onKickClick"
  >
    踢人
  </button>
</template>

<style scoped>
.kit-kick-menu {
  position: absolute;
  left: 50%;
  bottom: 100%;
  z-index: 30;
  transform: translateX(-50%);
  margin: 0 0 8px;
  padding: 12px 16px;
  border: 0;
  border-radius: 8px;
  background: rgba(68, 68, 68, 1);
  color: rgba(255, 255, 255, 1);
  font-size: 13px;
  font-weight: normal;
  line-height: 1.2;
  white-space: nowrap;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
}
.kit-kick-menu::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 100%;
  transform: translateX(-50%);
  border: 5px solid transparent;
  border-top-color: rgba(68, 68, 68, 1);
}
</style>
