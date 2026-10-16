/**
 * 背景音乐走桥时的启停。曲目文件由各游戏登记。
 * 开关和音量读设置。切后台和关页面前会停播，不改用户的开关。
 */
import { watch } from 'vue';
import { playViaBridge, setVolumeViaBridge, stopViaBridge } from '@/lib/rtc-audio';
import { whenBridgeCapabilityReady } from '@/lib/bridge-capability';
import {
  audioMasterGain,
  bgmEnabled,
  bgmVolumePercent,
  markBgmRegistered,
} from '@/lib/audio-settings';

export interface BgmTrack {
  src: string;
  /** 相对音量 0～1，再乘设置里的总音量。默认 1。 */
  fileGain?: number;
}

let track: BgmTrack | null = null;
let bridgePlaying = false;
let stopWait: Promise<void> = Promise.resolve();

function outputVolume(): number {
  const fileGain = track?.fileGain ?? 1;
  return Math.min(1, Math.max(0, fileGain * audioMasterGain(bgmVolumePercent.value)));
}

export function registerBgm(next: BgmTrack): void {
  track = next;
  markBgmRegistered();
}

export function startBgmWhenReady(): void {
  void whenBridgeCapabilityReady().then(() => {
    playRegisteredBgm();
  });
}

export function playRegisteredBgm(): void {
  if (!track || !bgmEnabled.value) return;
  if (playViaBridge(track.src, outputVolume(), true)) bridgePlaying = true;
}

/** 切后台或关页：停掉原生背景音乐，不改开关。 */
export function stopBgmForLeave(): Promise<void> {
  const wasBridge = bridgePlaying;
  bridgePlaying = false;
  if (!track || !wasBridge) {
    stopWait = Promise.resolve();
    return stopWait;
  }
  stopWait = stopViaBridge(track.src).then(() => undefined);
  return stopWait;
}

/** 回前台：等上一次停止完成，开关仍开着再播。 */
export function resumeBgmIfEnabled(): void {
  const wait = stopWait;
  void wait.then(() => {
    if (!bgmEnabled.value) return;
    playRegisteredBgm();
  });
}

watch(bgmVolumePercent, () => {
  if (!track || !bridgePlaying) return;
  setVolumeViaBridge(track.src, outputVolume());
});

watch(bgmEnabled, (on) => {
  if (!track) return;
  if (on) playRegisteredBgm();
  else void stopBgmForLeave();
});
