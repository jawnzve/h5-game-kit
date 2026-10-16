/** 页面四边距：onAIGameDevice.windowIns 除以 3。上边给顶栏让开刘海，左右和下边给整页。 */

export type DeviceInsets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

/** 边距写入 CSS 后派发，供 JS 量高的滚动区重测 */
export const DEVICE_INSETS_EVENT = 'kit:device-insets';

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

export function readAIGameDevice(response: unknown): {
  timestamp?: number;
  windowIns?: { top?: unknown; left?: unknown; bottom?: unknown; right?: unknown };
} | null {
  let data: unknown = response;
  if (typeof response === 'string') {
    try {
      data = JSON.parse(response) as unknown;
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== 'object') return null;
  const record = data as { timestamp?: unknown; windowIns?: unknown };
  const timestamp = typeof record.timestamp === 'number' ? record.timestamp : undefined;
  const windowIns =
    record.windowIns && typeof record.windowIns === 'object'
      ? (record.windowIns as { top?: unknown; left?: unknown; bottom?: unknown; right?: unknown })
      : undefined;
  return { timestamp, windowIns };
}

/** round(windowIns / 3)。左/右再加 16，下再加 20，上不加固定值。 */
export function insetsFromWindowIns(windowIns: {
  top?: unknown;
  left?: unknown;
  bottom?: unknown;
  right?: unknown;
}): DeviceInsets {
  return {
    top: Math.round(num(windowIns.top) / 3),
    bottom: Math.round(num(windowIns.bottom) / 3) + 20,
    left: Math.round(num(windowIns.left) / 3) + 16,
    right: Math.round(num(windowIns.right) / 3) + 16,
  };
}

/** 无桥 / 无 windowIns：按 0 代入 → 上 0、左 16、右 16、下 20 */
export const DEFAULT_DEVICE_INSETS: DeviceInsets = insetsFromWindowIns({
  top: 0,
  left: 0,
  bottom: 0,
  right: 0,
});

export function applyDeviceInsets(insets: DeviceInsets): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--kit-shell-padding-top', `${insets.top}px`);
  root.style.setProperty('--kit-shell-padding-right', `${insets.right}px`);
  root.style.setProperty('--kit-shell-padding-bottom', `${insets.bottom}px`);
  root.style.setProperty('--kit-shell-padding-left', `${insets.left}px`);
  window.__deviceInsets = insets;
  window.dispatchEvent(new CustomEvent(DEVICE_INSETS_EVENT, { detail: insets }));
}

/** 无 windowIns / 解析失败 → 与有桥但四边为 0 相同 */
export function applyAIGameDevicePayload(response: unknown): DeviceInsets {
  const parsed = readAIGameDevice(response);
  if (!parsed?.windowIns) {
    applyDeviceInsets(DEFAULT_DEVICE_INSETS);
    return DEFAULT_DEVICE_INSETS;
  }
  const insets = insetsFromWindowIns(parsed.windowIns);
  applyDeviceInsets(insets);
  return insets;
}
