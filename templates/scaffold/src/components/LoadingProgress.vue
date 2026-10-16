<script setup lang="ts">
import { computed } from 'vue';
import { formatAssetMegabytes, gameAssetPreloadProgress } from '@/lib/asset-preload';

const bytesText = computed(
  () =>
    `${formatAssetMegabytes(gameAssetPreloadProgress.loadedBytes)}/${formatAssetMegabytes(gameAssetPreloadProgress.totalBytes)}`,
);
const progressPct = computed(() => {
  const total = gameAssetPreloadProgress.totalBytes;
  if (total <= 0) return 0;
  return Math.min(100, (gameAssetPreloadProgress.loadedBytes / total) * 100);
});
</script>

<template>
  <div class="kit-loading-progress" data-testid="el-loading-spinner">
    <div
      class="kit-loading-track"
      data-testid="el-loading-progress"
      role="progressbar"
      :aria-valuemin="0"
      :aria-valuemax="100"
      :aria-valuenow="Math.round(progressPct)"
    >
      <div class="kit-loading-fill" :style="{ width: `${progressPct}%` }" />
    </div>
    <p class="kit-loading-bytes" data-testid="el-loading-bytes">{{ bytesText }}</p>
  </div>
</template>

<style scoped>
.kit-loading-track {
  width: 100%;
  height: 8px;
  overflow: hidden;
  background: var(--kit-loading-track, rgba(255, 255, 255, 0.15));
  border-radius: 999px;
}
.kit-loading-fill {
  height: 100%;
  background: var(--kit-loading-fill, var(--kit-accent-primary));
  border-radius: inherit;
}
.kit-loading-bytes {
  margin: 10px 0 0;
  color: var(--kit-text-primary);
  font-size: 13px;
  font-weight: normal;
}
</style>
