/**
 * App 桥能力探测（按桥独立，不按「高低版本」）。
 *
 * 方法写在打包的 hybirdapp-plugin.js 里，老 App 上 typeof 同样为真，不能当判据。
 * 限时内有任何应答（含业务失败）= 该桥可用；完全不回调 = 不支持。
 * 以后新增桥同理单独探测；Preview 用侧栏开关覆盖。
 */
import { computed, ref, watch } from 'vue';
import { queryMicState, queryRoleInRoom, setRtcAudioVolume, switchMicState } from '@/bridge';
import type { RoomRole } from '@/bridge/types';
import { applyAudioDefaultsForBridge } from '@/lib/audio-settings';

/** Preview 侧栏以开关覆盖探测结果（PreviewApp 置 true；App 恒 false） */
export const previewBridgeMock = ref(false);

export const previewRtcAudioSupported = ref(false);
export const previewMicBridgeSupported = ref(false);
export const previewRoleBridgeSupported = ref(false);
export const previewPersonalPanelSupported = ref(false);

const probedAudio = ref(false);
const probedRole = ref(false);
const probedMicBridge = ref(false);

export const bridgeAudioSupported = computed(() =>
  previewBridgeMock.value ? previewRtcAudioSupported.value : probedAudio.value,
);

export const bridgeRoleSupported = computed(() =>
  previewBridgeMock.value ? previewRoleBridgeSupported.value : probedRole.value,
);

export const bridgeMicAvailable = computed(() =>
  previewBridgeMock.value ? previewMicBridgeSupported.value : probedMicBridge.value,
);

/** 当前在麦（queryMicState 成功）。有麦桥时才有意义 */
export const bridgeMicSupported = ref(false);

export const micEnabled = ref(false);

export const roomRole = ref<RoomRole | null>(null);

/** 语音房房主 / 管理员（仅身份桥 role；不含本局 H5 房主） */
export const canKickPlayers = computed(
  () => roomRole.value === 'owner' || roomRole.value === 'admin',
);

/** 无麦桥：始终显示；有麦桥：仅在麦时显示 */
export const showMicSwitch = computed(
  () => !bridgeMicAvailable.value || bridgeMicSupported.value,
);

export const UPDATE_APP_FEATURE_TOAST = '更新APP使用此功能';

watch(previewRtcAudioSupported, (on) => {
  if (!previewBridgeMock.value) return;
  applyAudioDefaultsForBridge(on, true);
});

watch(previewMicBridgeSupported, (on) => {
  if (!previewBridgeMock.value) return;
  bridgeMicSupported.value = on;
  micEnabled.value = on;
});

watch(previewRoleBridgeSupported, (on) => {
  if (!previewBridgeMock.value) return;
  roomRole.value = on ? 'owner' : null;
});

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
  applyAudioDefaultsForBridge(probedAudio.value);
  releaseReady?.();
}

if (typeof window !== 'undefined') {
  window.setTimeout(settle, CAPABILITY_DEADLINE_MS);
}

export function whenBridgeCapabilityReady(): Promise<void> {
  return ready;
}

export function bridgeRoomId(): string {
  return probeRoomId;
}

export function markBridgeCapabilityUnavailable(): void {
  settle();
}

export async function probeBridgeCapabilities(roomId: string): Promise<void> {
  probeRoomId = roomId;

  const [role, audio, mic] = await Promise.all([
    queryRoleInRoom(roomId),
    setRtcAudioVolume(roomId, 1, 0),
    queryMicState(roomId),
  ]);

  probedRole.value = role.kind !== 'timeout';
  if (role.kind === 'ok') roomRole.value = role.data?.role ?? null;

  probedAudio.value = audio.kind !== 'timeout';

  if (mic.kind === 'timeout') {
    probedMicBridge.value = false;
  } else if (mic.kind === 'ok') {
    probedMicBridge.value = true;
    bridgeMicSupported.value = true;
    micEnabled.value = mic.data?.enabled === 1;
    voiceMode = mic.data?.voiceMode ?? 0;
  } else {
    probedMicBridge.value = true;
    bridgeMicSupported.value = false;
  }

  settle();
}

export async function refreshMicState(): Promise<void> {
  if (!probeRoomId || !bridgeMicAvailable.value) return;
  const mic = await queryMicState(probeRoomId);
  if (mic.kind === 'ok') {
    bridgeMicSupported.value = true;
    micEnabled.value = mic.data?.enabled === 1;
    voiceMode = mic.data?.voiceMode ?? 0;
  } else if (mic.kind === 'error') {
    bridgeMicSupported.value = false;
  }
}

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
