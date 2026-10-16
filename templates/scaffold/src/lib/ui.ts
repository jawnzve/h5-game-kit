import { inject, isRef, type InjectionKey, type Ref } from 'vue';

/** Preview 多视口 / App 壳：toast 挂载到当前 [data-toast-root] */
export const TOAST_ROOT_KEY: InjectionKey<
  Ref<HTMLElement | null> | HTMLElement | null
> = Symbol('toastRoot');

/** Toast */
export function toast(
  message: string,
  type = 'info',
  duration = 2000,
  mountRoot?: HTMLElement | null
): void {
  if (typeof window.showToast === 'function') {
    window.showToast(message, type, duration, mountRoot ?? undefined);
    return;
  }
  console.warn('[ui] showToast:', message);
}

/** 在 setup / composable 内调用，toast 显示在当前视口壳内 */
export function useViewportToast() {
  const root = inject(TOAST_ROOT_KEY, null);
  return (message: string, type = 'info', duration = 2000) => {
    const el =
      root == null ? undefined : isRef(root) ? root.value ?? undefined : root;
    toast(message, type, duration, el);
  };
}

/** 模态警告框 */
export function alertDialog(
  title: string,
  message: string,
  buttons: string[] = ['确定'],
  callback?: (label: string, index: number) => void,
  mountRoot?: HTMLElement | null,
): HTMLElement | undefined {
  const el = window.showAlert?.(title, message, buttons, callback, mountRoot ?? undefined);
  return el instanceof HTMLElement ? el : undefined;
}

export type AlertDialogOptions = {
  title: string;
  message: string;
  buttons?: string[];
  callback?: (label: string, index: number) => void;
  mountRoot?: HTMLElement | null;
  dismissOnMask?: boolean;
  errorCode?: string;
};

export function alertDialogOptions(options: AlertDialogOptions): HTMLElement | undefined {
  const el = window.showAlert?.({
    title: options.title,
    message: options.message,
    buttons: options.buttons ?? ['确定'],
    callback: options.callback,
    mountRoot: options.mountRoot ?? undefined,
    dismissOnMask: options.dismissOnMask,
    errorCode: options.errorCode,
  });
  return el instanceof HTMLElement ? el : undefined;
}

export function hideAlertDialog(mountRoot?: HTMLElement | null): void {
  window.hideAlert?.(mountRoot ?? undefined);
}

export function showGlobalLoading(message?: string, mountRoot?: HTMLElement | null): void {
  if (message || mountRoot) {
    window.showLoading?.({
      message: message ?? '',
      mountRoot: mountRoot ?? undefined,
    });
    return;
  }
  window.showLoading?.();
}

export function hideGlobalLoading(mountRoot?: HTMLElement | null): void {
  window.hideLoading?.(mountRoot ?? undefined);
}

/** 供请求层接全局转圈时使用（当前业务未接 web-loading） */
export const apiLoadingAdapter = {
  start: () => showGlobalLoading(),
  end: () => hideGlobalLoading(),
};

/** 命令式输入框（② 可 mount 到 DOM 节点；Vue 表单也可用原生 input） */
export function createInputField(options: Record<string, unknown>): InputFieldHandle {
  if (!window.createInputField) {
    throw new Error('web-input.js 未加载');
  }
  return window.createInputField(options);
}

export function validateInputLength(
  inputOrField: InputFieldHandle | HTMLInputElement,
  maxLength = 15
) {
  return window.validateInputLength?.(inputOrField, maxLength);
}

export interface LottieCanvasSize {
  width: number;
  height: number;
}

export interface LottieInitOptions {
  instanceId?: string;
  canvasId: string;
  src: string;
  autoplay?: boolean;
  loop?: boolean;
  cdnUrl?: string;
  setAsDefault?: boolean;
  /** 内联小动画（如 thinking）须固定尺寸，避免 WebAssembly buffer 与屏幕自适应冲突 */
  canvasSize?: LottieCanvasSize;
}

/** 默认全屏 canvas id（见 LottieCanvas.vue） */
export const DEFAULT_LOTTIE_CANVAS_ID = 'game-lottie-canvas';

export function getLottiePlayer(): LottiePlayerModule {
  if (!window.LottiePlayer) {
    throw new Error('web-lottie.js 未加载');
  }
  return window.LottiePlayer;
}

export function getLottieInstance(instanceId = 'default') {
  return getLottiePlayer().getInstance(instanceId);
}

/** 初始化 Lottie；动画文件放 public/assets/anim/*.lottie */
export function initLottie(options: LottieInitOptions): Promise<unknown> {
  return getLottiePlayer().init(options);
}

/** loading 阶段预加载：init(autoplay:false) + hide，ito 验证模式 */
export async function preloadLottie(options: Omit<LottieInitOptions, 'autoplay'>): Promise<void> {
  const instanceId = options.instanceId ?? 'default';
  const player = getLottiePlayer();
  if (player.getInstance(instanceId)) return;
  if (!document.getElementById(options.canvasId)) return;
  await player.init({ ...options, autoplay: false });
  player.hide(instanceId);
}

/** 已加载则 show 复用；否则 init。Vue v-if 导致 canvas 换节点时会 destroy 再 init */
export async function playLottie(options: LottieInitOptions): Promise<void> {
  const instanceId = options.instanceId ?? 'default';
  const canvas = document.getElementById(options.canvasId);
  if (!canvas) {
    console.warn(`[ui] playLottie: canvas #${options.canvasId} 不存在`);
    return;
  }

  const player = getLottiePlayer();
  const existing = player.getInstance(instanceId);
  const autoplay = options.autoplay !== false;

  if (existing?.instance) {
    if (existing.canvas === canvas) {
      player.show(instanceId, autoplay);
      return;
    }
    player.destroy(instanceId);
  }

  await player.init(options);
}

export function showLottie(instanceId = 'default', autoplay = true): void {
  getLottiePlayer().show(instanceId, autoplay);
}

export function hideLottie(instanceId = 'default'): void {
  getLottiePlayer().hide(instanceId);
}

export function playLottieInstance(instanceId = 'default'): void {
  getLottiePlayer().play(instanceId);
}

export function stopLottie(instanceId = 'default'): void {
  getLottiePlayer().stop(instanceId);
}

export function destroyLottie(instanceId = 'default'): void {
  getLottiePlayer().destroy(instanceId);
}

export function destroyAllLottie(): void {
  getLottiePlayer().destroyAll();
}
