/**
 * 准备阶段头像菜单（查看面板 + 踢人）与确认框。
 * 菜单样式在 KickMenu.vue。权限只认语音房身份桥 owner/admin，本局 H5 房主不能踢。
 */
import { ref, watch } from 'vue';
import { alertDialog, toast } from '@/lib/ui';
import {
  bridgeRoleSupported,
  canKickPlayers,
  UPDATE_APP_FEATURE_TOAST,
} from '@/lib/bridge-capability';

export interface KickTarget {
  id: string;
  name: string;
  avatarUrl?: string;
  gender?: number;
  /** Preview 多视口：只在该 viewport 显示；App 不传 */
  viewportId?: string;
}

export const kickTarget = ref<KickTarget | null>(null);

export function isKickMenuForViewport(
  target: KickTarget | null | undefined,
  viewportId: string,
): boolean {
  if (!target) return false;
  if (target.viewportId == null || target.viewportId === '') return true;
  return target.viewportId === viewportId;
}

export const KICK_REJOIN_MS = 30_000;
export const KICKED_TOAST = '被房主或管理员踢出游戏';
export const KICK_NO_PERMISSION_TOAST = '仅语音房房主、管理员可以踢人';

let kickHandler: ((targetId: string) => void) | null = null;

/** App 里把这里接到游戏服的 kick。Preview 可换成本地处理。 */
export function setKickHandler(handler: ((targetId: string) => void) | null): void {
  kickHandler = handler;
}

export function requestKick(targetId: string): void {
  kickHandler?.(targetId);
}

export function openKickSheet(target: KickTarget): void {
  kickTarget.value = target;
}

export function closeKickSheet(): void {
  kickTarget.value = null;
}

/** 再点同一个人则收起。 */
export function toggleKickSheet(target: KickTarget): void {
  if (
    kickTarget.value?.id === target.id &&
    (target.viewportId == null ||
      target.viewportId === '' ||
      kickTarget.value.viewportId === target.viewportId)
  ) {
    kickTarget.value = null;
    return;
  }
  kickTarget.value = target;
}

let outsideCloseInstalled = false;

/** 点菜单以外的地方收起。KickMenu 挂载时调用一次。 */
export function installKickOutsideClose(): void {
  if (outsideCloseInstalled || typeof document === 'undefined') return;
  outsideCloseInstalled = true;
  const onPointerDown = (e: Event) => {
    const t = e.target;
    if (t instanceof Element && t.closest('.kit-kick-menu')) return;
    closeKickSheet();
  };
  watch(kickTarget, (target) => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    if (target) document.addEventListener('pointerdown', onPointerDown, true);
  });
}

export function kickBlockedToast(remainSec: number): string {
  return `被踢出 ${remainSec}s内不能加入`;
}

export function kickRemainSec(untilMs: number | undefined | null, nowMs: number): number {
  if (untilMs == null || !Number.isFinite(untilMs)) return 0;
  const left = untilMs - nowMs;
  if (left <= 0) return 0;
  return Math.ceil(left / 1000);
}

/**
 * 冷却还没结束就点加入：按当前剩余秒数吐司，并返回 true。
 * untilMs 是解禁时刻（毫秒），nowMs 用游戏自己的服务器时间。
 */
export function toastIfKickBlocked(untilMs: number | undefined | null, nowMs: number): boolean {
  const remain = kickRemainSec(untilMs, nowMs);
  if (remain <= 0) return false;
  toast(kickBlockedToast(remain), 'error');
  return true;
}

export function kickConfirmMessage(name: string): string {
  return `确认将 ${name} 移出本局？移出后 30 秒内 TA 无法重新加入。`;
}

/**
 * 仅语音房 owner/admin（身份桥）。selfIsHost 保留兼容调用方，不再授予踢人权。
 * 无身份桥 toast 更新 App；有桥非房管 toast 无权限；通过后弹确认。
 */
export function guardKick(options: {
  name: string;
  selfIsHost?: boolean;
  onConfirm: () => void | Promise<void>;
}): void {
  void options.selfIsHost;
  if (!bridgeRoleSupported.value) {
    toast(UPDATE_APP_FEATURE_TOAST, 'error');
    return;
  }
  if (!canKickPlayers.value) {
    toast(KICK_NO_PERMISSION_TOAST, 'error');
    return;
  }
  alertDialog('移出玩家', kickConfirmMessage(options.name), ['取消', '确认移出'], (label, index) => {
    if (label === '确认移出' || index === 1) void options.onConfirm();
  });
}
