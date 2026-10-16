/**
 * 设置里的音乐和音效。弹窗外壳由各游戏自己画。
 * 有音效桥时默认 50，没有时默认 30。用户拖过滑条后不再被探测结果改掉。
 */
import { ref } from 'vue';

/** 滑条 50 表示各音频用自己的基准音量（倍率 1）。 */
export const AUDIO_GAIN_BASE_PERCENT = 50;
export const AUDIO_DEFAULT_PERCENT_BRIDGE = 50;
export const AUDIO_DEFAULT_PERCENT_H5 = 30;

export const bgmEnabled = ref(true);
export const bgmVolumePercent = ref(AUDIO_DEFAULT_PERCENT_BRIDGE);
export const sfxEnabled = ref(true);
export const sfxVolumePercent = ref(AUDIO_DEFAULT_PERCENT_BRIDGE);

let userAdjusted = false;
const bgmRegistered = ref(false);
const sfxRegistered = ref(false);

export function clampAudioPercent(value: number): number {
  if (!Number.isFinite(value)) return AUDIO_GAIN_BASE_PERCENT;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** 50 → 1，100 → 2，0 → 0。实际播放再限制到 0～1。 */
export function audioMasterGain(percent: number): number {
  return clampAudioPercent(percent) / AUDIO_GAIN_BASE_PERCENT;
}

export function isBgmRegistered(): boolean {
  return bgmRegistered.value;
}

export function isSfxRegistered(): boolean {
  return sfxRegistered.value;
}

/** 有背景音乐时调用。设置里才会出现音乐行。 */
export function markBgmRegistered(): void {
  bgmRegistered.value = true;
}

/** 有按钮音、旁白等音效时调用。设置里才会出现音效行。 */
export function registerSfx(): void {
  sfxRegistered.value = true;
}

export function setBgmEnabled(on: boolean): void {
  bgmEnabled.value = on;
}

export function setSfxEnabled(on: boolean): void {
  sfxEnabled.value = on;
}

export function setBgmVolumePercent(value: number): void {
  userAdjusted = true;
  bgmVolumePercent.value = clampAudioPercent(value);
}

export function setSfxVolumePercent(value: number): void {
  userAdjusted = true;
  sfxVolumePercent.value = clampAudioPercent(value);
}

/** 桥探测结束后套用默认音量。force 用于 Preview 手动切换高低版本。 */
export function applyAudioDefaultsForBridge(hasAudioBridge: boolean, force = false): void {
  if (userAdjusted && !force) return;
  const percent = hasAudioBridge ? AUDIO_DEFAULT_PERCENT_BRIDGE : AUDIO_DEFAULT_PERCENT_H5;
  bgmVolumePercent.value = percent;
  sfxVolumePercent.value = percent;
}
