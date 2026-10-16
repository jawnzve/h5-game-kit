<script setup lang="ts">
defineProps<{
  /** spectator 观众；host 房主；seated 其他已入座 */
  role: 'spectator' | 'host' | 'seated';
}>();

defineEmits<{
  join: [];
  leave: [];
  start: [];
  cancel: [];
}>();
</script>

<template>
  <div class="kit-ready-footer" data-testid="el-ready-footer">
    <button
      v-if="role === 'spectator'"
      type="button"
      class="kit-ready-btn is-primary"
      data-testid="el-btn-join"
      @click="$emit('join')"
    >
      加入游戏
    </button>
    <template v-else-if="role === 'host'">
      <button type="button" class="kit-ready-btn" data-testid="el-btn-leave-game" @click="$emit('leave')">
        离开游戏
      </button>
      <button
        type="button"
        class="kit-ready-btn is-primary"
        data-testid="el-btn-start-game"
        @click="$emit('start')"
      >
        开始游戏
      </button>
    </template>
    <button
      v-else
      type="button"
      class="kit-ready-btn"
      data-testid="el-btn-cancel-ready"
      @click="$emit('cancel')"
    >
      取消准备
    </button>
  </div>
</template>

<style scoped>
.kit-ready-footer {
  display: flex;
  align-items: center;
}
.kit-ready-btn {
  flex: 1;
  min-height: var(--kit-btn-min-height, 48px);
  margin: 0 8px 0 0;
  padding: 0 12px;
  border: 1px solid var(--kit-ready-btn-border, var(--kit-btn-border));
  border-radius: var(--kit-btn-radius, 10px);
  background: var(--kit-ready-btn-bg, var(--kit-bg-subtle));
  color: var(--kit-ready-btn-text, var(--kit-text-primary));
  font-size: 15px;
  font-weight: bold;
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
}
.kit-ready-btn:last-child {
  margin-right: 0;
}
.kit-ready-btn.is-primary {
  border-color: transparent;
  background: var(--kit-ready-btn-primary-bg, var(--kit-btn-primary-bg));
  color: var(--kit-ready-btn-primary-text, var(--kit-btn-primary-text));
}
</style>
