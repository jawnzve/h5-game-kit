import { onUnmounted, watch, type Ref } from 'vue';
import {
  alertDialogOptions,
  hideAlertDialog,
  hideGlobalLoading,
  showGlobalLoading,
} from '@/lib/ui';
import { copyForRuntimeRecovery, type RuntimeRecoveryState } from '@/lib/runtime-recovery';

/** 局内恢复：转圈「同步数据中...」；失败警告框，不吐司。 */
export function useRuntimeRecoveryUi(options: {
  recovery: Ref<RuntimeRecoveryState | null>;
  onRetry: () => void;
  mountRoot: () => HTMLElement | null;
}) {
  function clearUi() {
    const root = options.mountRoot();
    if (root) {
      hideGlobalLoading(root);
      hideAlertDialog(root);
      return;
    }
    hideGlobalLoading();
    hideAlertDialog();
  }

  watch(
    () => options.recovery.value,
    (state) => {
      clearUi();
      if (!state) return;

      const copy = copyForRuntimeRecovery(state.kind);
      const root = options.mountRoot();

      if (state.phase === 'loading') {
        showGlobalLoading(copy.loadingMessage, root);
        return;
      }

      const el = alertDialogOptions({
        title: copy.failTitle,
        message: copy.failMessage,
        buttons: [copy.retryLabel],
        dismissOnMask: false,
        mountRoot: root,
        callback: () => {
          options.onRetry();
        },
      });
      if (el) {
        el.setAttribute('data-testid', 'el-runtime-recovery-alert');
        el.querySelector('button')?.setAttribute('data-testid', 'el-runtime-recovery-retry');
      }
    },
    { immediate: true },
  );

  onUnmounted(() => {
    clearUi();
  });
}
