/**
 * 有 RTC 音频桥时把音频交给 App 的原生播放器。
 * 同一个 musicId 同时只播一条，所以每个文件地址固定一个 id。publish 恒为 0，只在本机播。
 */
import { finishRtcAudio, playRtcAudio, setRtcAudioVolume } from '@/bridge';
import { bridgeAudioSupported, bridgeRoomId } from '@/lib/bridge-capability';

const musicIds = new Map<string, number>();

export function musicIdFor(src: string): number {
  let id = musicIds.get(src);
  if (id === undefined) {
    id = musicIds.size + 1;
    musicIds.set(src, id);
  }
  return id;
}

function absoluteUrl(src: string): string {
  if (typeof window === 'undefined') return src;
  return new URL(src, window.location.href).href;
}

function bridgeVolume(volume: number): number {
  return Math.round(Math.min(1, Math.max(0, volume)) * 100);
}

export function rtcAudioActive(): boolean {
  return bridgeAudioSupported.value && !!bridgeRoomId();
}

/** 返回 false 表示没有音频桥，调用方改走页面内播放。 */
export function playViaBridge(src: string, volume: number, loop = false): boolean {
  if (!rtcAudioActive()) return false;
  void playRtcAudio(bridgeRoomId(), musicIdFor(src), absoluteUrl(src), loop, bridgeVolume(volume));
  return true;
}

export function stopViaBridge(src: string): Promise<boolean> {
  if (!rtcAudioActive()) return Promise.resolve(false);
  return finishRtcAudio(bridgeRoomId(), musicIdFor(src)).then(
    () => true,
    () => false,
  );
}

export function setVolumeViaBridge(src: string, volume: number): boolean {
  if (!rtcAudioActive()) return false;
  void setRtcAudioVolume(bridgeRoomId(), musicIdFor(src), bridgeVolume(volume));
  return true;
}
