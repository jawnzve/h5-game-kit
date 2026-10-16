/**
 * 进房要预加载的文件。各游戏改成自己的切片和音效路径。
 * 没有文件时体积为 0，进度直接走完。
 */
export const PRELOAD_ASSET_URLS: readonly string[] = [];

export function preloadAssetKind(url: string): 'image' | 'audio' {
  if (url.endsWith('.webp') || url.endsWith('.png') || url.endsWith('.jpg') || url.endsWith('.jpeg')) {
    return 'image';
  }
  return 'audio';
}
