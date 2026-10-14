/**
 * 禁止 iOS WebView 整页上下拖动回弹，同时不影响页面内的滚动区域。
 *
 * 不用选择器白名单：从手指下的元素往上找，只要有一层在这次手势方向上还能滚，
 * 就交给浏览器；一层都滚不动（含滚到头）才 preventDefault，这样系统就没有
 * 可以「多拖出来」的对象。新增滚动区域不需要改这里。
 */

type Axis = 'x' | 'y';

const SCROLLABLE_OVERFLOW = /(auto|scroll|overlay)/;

let lastX = 0;
let lastY = 0;

/** 这些控件自己吃拖动手势（滑块、多行输入），不参与判断 */
function isSelfDraggingControl(el: Element): boolean {
  if (el instanceof HTMLTextAreaElement) return true;
  return el instanceof HTMLInputElement && el.type === 'range';
}

function canScrollFurther(el: Element, axis: Axis, delta: number): boolean {
  const style = getComputedStyle(el);
  if (axis === 'y') {
    if (!SCROLLABLE_OVERFLOW.test(style.overflowY)) return false;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 1) return false;
    /* 手指往下拖（delta>0）= 内容往上回滚，需要 scrollTop > 0 */
    return delta > 0 ? el.scrollTop > 0 : el.scrollTop < max - 1;
  }
  if (!SCROLLABLE_OVERFLOW.test(style.overflowX)) return false;
  const max = el.scrollWidth - el.clientWidth;
  if (max <= 1) return false;
  /* RTL 下 scrollLeft 为负，取绝对值统一处理 */
  const left = Math.abs(el.scrollLeft);
  return delta > 0 ? left > 0 : left < max - 1;
}

function shouldAllowMove(target: EventTarget | null, axis: Axis, delta: number): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (isSelfDraggingControl(el)) return true;
    if (canScrollFurther(el, axis, delta)) return true;
    el = el.parentElement;
  }
  return false;
}

function onTouchStart(e: TouchEvent): void {
  const t = e.touches[0];
  if (!t) return;
  lastX = t.clientX;
  lastY = t.clientY;
}

function onTouchMove(e: TouchEvent): void {
  if (!e.cancelable || e.touches.length !== 1) return;
  const t = e.touches[0];
  const dx = t.clientX - lastX;
  const dy = t.clientY - lastY;
  lastX = t.clientX;
  lastY = t.clientY;
  if (dx === 0 && dy === 0) return;

  const axis: Axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  const delta = axis === 'x' ? dx : dy;
  if (!shouldAllowMove(e.target, axis, delta)) e.preventDefault();
}

let installed = false;

export function installPageScrollLock(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove', onTouchMove, { passive: false });
}
