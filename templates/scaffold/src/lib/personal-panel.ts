/**
 * 打开 App 用户面板（personalPanel）。
 * 无桥 / 超时：toast「更新APP查看用户面板」。
 * Preview 以侧栏「用户面板桥」开关为准。
 */
import { openPersonalPanel } from '@/bridge';
import {
  previewBridgeMock,
  previewPersonalPanelSupported,
} from '@/lib/bridge-capability';
import { toast } from '@/lib/ui';

export const UPDATE_APP_PERSONAL_PANEL_TOAST = '更新APP查看用户面板';

type ToastFn = (message: string, type?: string) => void;

export async function openPlayerPersonalPanel(
  player: { id: string; name: string; avatarUrl?: string; gender?: number },
  notify: ToastFn = toast,
  from = 'h5-game',
): Promise<void> {
  if (previewBridgeMock.value) {
    if (!previewPersonalPanelSupported.value) {
      notify(UPDATE_APP_PERSONAL_PANEL_TOAST, 'error');
      return;
    }
    notify('已打开用户面板（Preview）', 'info');
    return;
  }

  const userInfo = {
    name: player.name,
    nickname: player.name,
    avatarUrl: player.avatarUrl ?? '',
    gender: player.gender ?? 0,
  };
  const res = await openPersonalPanel(player.id, userInfo, from);
  if (res.kind === 'ok') return;
  notify(UPDATE_APP_PERSONAL_PANEL_TOAST, 'error');
}
