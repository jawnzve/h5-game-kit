/**
 * App 桥版本能力探测。
 *
 * 插件文件里这些方法始终存在，不能用 typeof 判断版本。
 * queryRoleInRoom 有任何应答（含业务失败）是高版本，超时是低版本。
 */
import { computed, ref, watch } from 'vue';
import { queryMicState, queryRoleInRoom, switchMicState } from '@/bridge';
import type { RoomRole } from '@/bridge/types';
import { applyAudioDefaultsForBridge } from '@/lib/audio-settings';

/** 有 RTC 音频桥：音乐交给原生播放器 */
export const bridgeAudioSupported = ref(false);

/** 高版本且当前在麦：显示麦克风开关 */
export const bridgeMicSupported = ref(false);

export const micEnabled = ref(false);

export const roomRole = ref<RoomRole | null>(null);

/** Preview 勾选高版本。真机以探测结果为准。 */
export const previewBridgeHigh = ref(false);

export const isHighAppBridge = computed(
  () => previewBridgeHigh.value || bridgeAudioSupported.value,
);

/** 房主或管理员可以踢人（还要再看版本） */
export const canKickPlayers = computed(
  () => roomRole.value === 'owner' || roomRole.value === 'admin',
);

/**
 * 高版本只有确认在麦才显示开关。
 * 低版本拿不到在麦状态，开关一直显示，点击提示更新 App。
 */
export const showMicSwitch = computed(
  () => !isHighAppBridge.value || bridgeMicSupported.value,
);

export const UPDATE_APP_FEATURE_TOAST = '更新APP使用此功能';

const CAPABILITY_DEADLINE_MS = 5000;

let voiceMode = 0;
let probeRoomId = '';
let settled = false;
let releaseReady: (() => void) | null = null;

const ready = new Promise<void>((resolve) => {
  releaseReady = resolve;
});

function settle(): void {
  if (settled) return;
  settled = true;
  releaseReady?.();
}

if (typeof window !== 'undefined') {
  window.setTimeout(settle, CAPABILITY_DEADLINE_MS);
}

/** 背景音乐等探测结束再播，避免用错版本。 */
export function whenBridgeCapabilityReady(): Promise<void> {
  return ready;
}

export function bridgeRoomId(): string {
  return probeRoomId;
}

/** 无桥环境：按低版本处理 */
export function markBridgeCapabilityUnavailable(): void {
  settle();
}

export async function probeBridgeCapabilities(roomId: string): Promise<void> {
  probeRoomId = roomId;
  const role = await queryRoleInRoom(roomId);
  bridgeAudioSupported.value = role.kind !== 'timeout';
  applyAudioDefaultsForBridge(bridgeAudioSupported.value);
  if (role.kind === 'ok') roomRole.value = role.data?.role ?? null;
  settle();
  if (!bridgeAudioSupported.value) return;
  await refreshMicState();
}

/** 成功 = 在麦；业务错误 = 不在麦并隐藏；超时不改显示。 */
export async function refreshMicState(): Promise<void> {
  if (!probeRoomId || !bridgeAudioSupported.value) return;
  const mic = await queryMicState(probeRoomId);
  if (mic.kind === 'ok') {
    bridgeMicSupported.value = true;
    micEnabled.value = mic.data?.enabled === 1;
    voiceMode = mic.data?.voiceMode ?? 0;
  } else if (mic.kind === 'error') {
    bridgeMicSupported.value = false;
  }
}

/** 桥拒绝时保持原值；业务错误通常是刚下麦，顺手藏开关。 */
export async function setMicEnabled(on: boolean): Promise<boolean> {
  if (!probeRoomId) {
    micEnabled.value = on;
    return on;
  }
  const res = await switchMicState(probeRoomId, on, voiceMode);
  if (res.kind === 'ok') {
    micEnabled.value = res.data?.enabled === 1;
    voiceMode = res.data?.voiceMode ?? voiceMode;
  } else if (res.kind === 'error') {
    bridgeMicSupported.value = false;
  }
  return micEnabled.value;
}

watch(previewBridgeHigh, (high) => {
  bridgeMicSupported.value = high;
  micEnabled.value = high;
  applyAudioDefaultsForBridge(high, true);
});
