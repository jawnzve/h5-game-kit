<script setup lang="ts">
import { computed } from 'vue';
import {
  LOADING_FAIL_HINT,
  LOADING_FAIL_HINT_EXTRA,
  resolveLoadingCheckRows,
  type LoadingCheckOverrides,
} from '@/lib/loading-fail';

const props = defineProps<{
  failCode: string | null;
  overrides?: LoadingCheckOverrides | null;
}>();

const rows = computed(() => resolveLoadingCheckRows(props.failCode, props.overrides));
</script>

<template>
  <div v-if="failCode" class="kit-loading-fail" data-testid="el-loading-fail">
    <p class="kit-loading-fail-hint" data-testid="el-loading-fail-hint">{{ LOADING_FAIL_HINT }}</p>
    <p class="kit-loading-fail-extra" data-testid="el-loading-fail-hint-extra">{{ LOADING_FAIL_HINT_EXTRA }}</p>
    <ol class="kit-loading-checks" data-testid="el-loading-check-list">
      <li
        v-for="row in rows"
        :key="row.id"
        class="kit-loading-check"
        :data-testid="`el-loading-check-${row.id}`"
        :data-status="row.status"
      >
        <span class="kit-loading-mark">
          <template v-if="row.status === 'passed'">✓</template>
          <template v-else-if="row.status === 'failed'">✕</template>
          <template v-else-if="row.status === 'timeout'">⏱</template>
          <template v-else>·</template>
        </span>
        {{ row.label }}
      </li>
    </ol>
  </div>
</template>

<style scoped>
.kit-loading-fail-hint,
.kit-loading-fail-extra {
  margin: 0 0 8px;
  color: var(--kit-text-primary);
  font-size: 14px;
  font-weight: normal;
}
.kit-loading-checks {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}
.kit-loading-check {
  margin: 0 0 6px;
  color: var(--kit-text-secondary);
  font-size: 13px;
  font-weight: normal;
}
.kit-loading-check[data-status='passed'] {
  color: var(--kit-text-primary);
}
.kit-loading-check[data-status='failed'],
.kit-loading-check[data-status='timeout'] {
  color: var(--kit-accent-danger);
}
.kit-loading-mark {
  display: inline-block;
  width: 1.2em;
}
</style>
