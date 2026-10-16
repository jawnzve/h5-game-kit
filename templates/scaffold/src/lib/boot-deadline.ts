/**
 * 进房检测的 8 秒只决定还能不能发下一步。
 * 已经发出的请求用自己的 8 秒，到点不掐断，回来后再判断。
 */
import { bootTimeoutCodeForStep, type LoadingCheckStepId, type LoadingFailCode } from '@/lib/loading-fail';

export const BOOT_DEADLINE_MS = 8000;
export const BOOT_REQUEST_TIMEOUT_MS = 8000;

export class BootDeadlineError extends Error {
  loadingCode: LoadingFailCode;

  constructor(step: LoadingCheckStepId) {
    const loadingCode = bootTimeoutCodeForStep(step);
    super(loadingCode);
    this.loadingCode = loadingCode;
  }
}

export function createBootDeadline(now = Date.now()) {
  const deadline = now + BOOT_DEADLINE_MS;
  return {
    remainingMs(): number {
      return Math.max(0, deadline - Date.now());
    },
    /** 发新请求前调用。8 秒已过则不再发。 */
    assertCanStart(step: LoadingCheckStepId): void {
      if (Date.now() >= deadline) throw new BootDeadlineError(step);
    },
    /** 这次请求自己的等待时间，不按总时间剩余去掐。 */
    requestTimeoutMs(): number {
      return BOOT_REQUEST_TIMEOUT_MS;
    },
  };
}
