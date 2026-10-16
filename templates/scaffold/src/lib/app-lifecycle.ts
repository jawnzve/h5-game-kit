import {
  getVoiceRoomInfo,
  isInApp,
  onAIGameDevice,
  onDidEnterBackground,
  onWillEnterForeground,
} from '@/bridge';
import { resumeBgmIfEnabled, stopBgmForLeave } from '@/lib/bgm-bridge';
import { refreshMicState } from '@/lib/bridge-capability';
import {
  applyAIGameDevicePayload,
  applyDeviceInsets,
  DEFAULT_DEVICE_INSETS,
} from '@/lib/device-insets';
import { resumeForegroundRoom } from '@/lib/foreground-room';
import { applyServerTime } from '@/lib/server-time';
import { triggerForegroundSync, triggerReconnectSync } from '@/lib/game-sync';
import { fetchServerTime } from '@/services/health';

/**
 * App 生命周期：页面四边距 + 回前台校时。房号变了走换房回调，否则 sync。
 * onAIGameDevice 只取 windowIns，不用桥 timestamp。
 */
export function initAppLifecycle(): void {
  applyDeviceInsets(window.__deviceInsets ?? DEFAULT_DEVICE_INSETS);

  onAIGameDevice((info) => {
    applyAIGameDevicePayload(info);
  });

  onDidEnterBackground(() => {
    if (window.ServerTimeSync?.isInitialized?.()) {
      window.ServerTimeSync.stopTimer();
    }
    void stopBgmForLeave();
  });

  onWillEnterForeground(() => {
    void (async () => {
      try {
        applyServerTime(await fetchServerTime());
      } catch (e) {
        console.warn('[lifecycle] foreground health calibrate failed', e);
      }
      void refreshMicState();
      resumeBgmIfEnabled();
      let roomResult: 'sync' | 'switched' = 'sync';
      if (isInApp()) {
        roomResult = await resumeForegroundRoom(async () => {
          const info = await getVoiceRoomInfo();
          return info?.roomId != null ? String(info.roomId) : '';
        });
      }
      if (roomResult !== 'switched') void triggerForegroundSync();
    })();
  });

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      void triggerReconnectSync();
    });
  }
}
