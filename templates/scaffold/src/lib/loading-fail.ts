/** Loading 阶段有序检测步骤（桥 token / roomId 分列，便于区分卡点） */
export const LOADING_CHECK_STEPS = [
  { id: 'bridge_token', label: '获取 token' },
  { id: 'bridge_room', label: '获取 roomId' },
  { id: 'time_sync', label: '同步服务器时间' },
  { id: 'im_token', label: '获取用户信息' },
  { id: 'sync', label: '同步游戏状态' },
] as const;

export type LoadingCheckStepId = (typeof LOADING_CHECK_STEPS)[number]['id'];

/**
 * Loading 失败错误码（细粒度，便于排查）。
 * 约定：传输层可先抛通用 `http_timeout` / `network_error`，
 * Loading 再映射为带步骤前缀的细码。
 */
export const LOADING_FAIL_CODES = [
  // ——— 1. 获取 token（桥 / 显式 sim 缺 userId） ———
  'bridge_unavailable',
  'bridge_token_timeout',
  'bridge_token_callback_error',
  'bridge_token_empty',
  'sim_userid_missing',

  // ——— 2. 获取 roomId（桥 / 显式 sim 缺 roomId） ———
  'bridge_room_timeout',
  'bridge_room_callback_error',
  'bridge_room_empty',
  'sim_room_missing',

  // ——— 3. 校时 GET /health ———
  'time_sync_http_timeout',
  'time_sync_network_error',
  'time_sync_http_error',
  'time_sync_bad_response',

  // ——— 4. 用户信息 POST im-token ———
  'im_token_http_timeout',
  'im_token_network_error',
  'im_token_http_error',
  'im_token_sign_expired',
  'im_token_rejected',
  'im_token_no_user',

  // ——— 5. 同步 POST sync ———
  'sync_http_timeout',
  'sync_network_error',
  'sync_http_error',
  'sync_sign_expired',
  'sync_rejected',
  'sync_bad_response',

  // ——— 阶段总门禁 8s（按当时卡在哪一步） ———
  'boot_timeout_bridge_token',
  'boot_timeout_bridge_room',
  'boot_timeout_time_sync',
  'boot_timeout_im_token',
  'boot_timeout_sync',
] as const;

export type LoadingFailCode = (typeof LOADING_FAIL_CODES)[number];

export const LOADING_FAIL_HINT = '加载失败，请使用 App 刷新重试';

export const LOADING_FAIL_HINT_EXTRA = '如多次刷新失败，请截图反馈给我们';

export const LOADING_FAIL_CODE_LABELS: Record<LoadingFailCode, string> = {
  bridge_unavailable: '1. 桥不可用',
  bridge_token_timeout: '1. token 桥回调超时',
  bridge_token_callback_error: '1. token 桥回调失败',
  bridge_token_empty: '1. token 为空',
  sim_userid_missing: '1. sim 缺少 simUserId',

  bridge_room_timeout: '2. roomId 桥回调超时',
  bridge_room_callback_error: '2. roomId 桥回调失败',
  bridge_room_empty: '2. roomId 为空',
  sim_room_missing: '2. sim 缺少 roomId',

  time_sync_http_timeout: '3. 校时 HTTP 超时',
  time_sync_network_error: '3. 校时网络错误',
  time_sync_http_error: '3. 校时 HTTP 非 2xx',
  time_sync_bad_response: '3. 校时响应无 serverTime',

  im_token_http_timeout: '4. 用户信息 HTTP 超时',
  im_token_network_error: '4. 用户信息网络错误',
  im_token_http_error: '4. 用户信息 HTTP 非 2xx',
  im_token_sign_expired: '4. 用户信息签名过期',
  im_token_rejected: '4. 查不到该用户资料',
  im_token_no_user: '4. 响应缺少 userId',

  sync_http_timeout: '5. sync HTTP 超时',
  sync_network_error: '5. sync 网络错误',
  sync_http_error: '5. sync HTTP 非 2xx',
  sync_sign_expired: '5. sync 签名过期',
  sync_rejected: '5. sync 业务拒绝',
  sync_bad_response: '5. sync 响应无 snapshot',

  boot_timeout_bridge_token: '总超时 · 卡在获取 token',
  boot_timeout_bridge_room: '总超时 · 卡在获取 roomId',
  boot_timeout_time_sync: '总超时 · 卡在校时',
  boot_timeout_im_token: '总超时 · 卡在用户信息',
  boot_timeout_sync: '总超时 · 卡在同步游戏状态',
};

/**
 * 失败码 → 卡在第几步（0-based）。
 */
export const LOADING_FAIL_STEP_INDEX: Record<LoadingFailCode, number> = {
  bridge_unavailable: 0,
  bridge_token_timeout: 0,
  bridge_token_callback_error: 0,
  bridge_token_empty: 0,
  sim_userid_missing: 0,

  bridge_room_timeout: 1,
  bridge_room_callback_error: 1,
  bridge_room_empty: 1,
  sim_room_missing: 1,

  time_sync_http_timeout: 2,
  time_sync_network_error: 2,
  time_sync_http_error: 2,
  time_sync_bad_response: 2,

  im_token_http_timeout: 3,
  im_token_network_error: 3,
  im_token_http_error: 3,
  im_token_sign_expired: 3,
  im_token_rejected: 3,
  im_token_no_user: 3,

  sync_http_timeout: 4,
  sync_network_error: 4,
  sync_http_error: 4,
  sync_sign_expired: 4,
  sync_rejected: 4,
  sync_bad_response: 4,

  boot_timeout_bridge_token: 0,
  boot_timeout_bridge_room: 1,
  boot_timeout_time_sync: 2,
  boot_timeout_im_token: 3,
  boot_timeout_sync: 4,
};

export type LoadingCheckStatus = 'passed' | 'failed' | 'timeout' | 'pending';

/** 并行/批量校验时，各步骤对应的错误码 */
export type LoadingStepErrorCodes = Partial<Record<LoadingCheckStepId, LoadingFailCode>>;

export interface LoadingCheckRow {
  id: LoadingCheckStepId;
  label: string;
  status: LoadingCheckStatus;
}

export function isBootTimeoutCode(code: string | null | undefined): boolean {
  return typeof code === 'string' && code.startsWith('boot_timeout_');
}

/** 无运行时状态时，按错误码推断并行步骤结果（Preview Mock / 兜底） */
export function inferLoadingCheckOverrides(
  failCode: string | null | undefined,
): LoadingCheckOverrides {
  const code = (LOADING_FAIL_CODES as readonly string[]).includes(failCode ?? '')
    ? (failCode as LoadingFailCode)
    : null;
  if (!code) return {};

  if (isBootTimeoutCode(code)) {
    const failAt = LOADING_FAIL_STEP_INDEX[code];
    const out: LoadingCheckOverrides = {};
    for (let i = 0; i < failAt; i++) {
      out[LOADING_CHECK_STEPS[i].id] = 'passed';
    }
    return out;
  }

  if (
    code === 'bridge_room_timeout' ||
    code === 'bridge_room_callback_error' ||
    code === 'bridge_room_empty' ||
    code === 'sim_room_missing'
  ) {
    return { bridge_token: 'passed' };
  }

  if (code === 'sim_userid_missing') {
    return { bridge_token: 'failed' };
  }

  return {};
}

/** 并行步骤的实际结果；串行步骤仍由 failCode 推断 */
export type LoadingCheckOverrides = Partial<Record<LoadingCheckStepId, LoadingCheckStatus>>;

/** Preview Mock：桥 token 步骤可选失败码 */
export const BRIDGE_TOKEN_FAIL_CODES = [
  'bridge_unavailable',
  'bridge_token_timeout',
  'bridge_token_callback_error',
  'bridge_token_empty',
  'sim_userid_missing',
  'boot_timeout_bridge_token',
] as const satisfies readonly LoadingFailCode[];

/** Preview Mock：桥 roomId 步骤可选失败码 */
export const BRIDGE_ROOM_FAIL_CODES = [
  'bridge_room_timeout',
  'bridge_room_callback_error',
  'bridge_room_empty',
  'sim_room_missing',
  'boot_timeout_bridge_room',
] as const satisfies readonly LoadingFailCode[];

function isBridgeTokenFailCode(code: LoadingFailCode): boolean {
  return (BRIDGE_TOKEN_FAIL_CODES as readonly string[]).includes(code);
}

function isBridgeRoomFailCode(code: LoadingFailCode): boolean {
  return (BRIDGE_ROOM_FAIL_CODES as readonly string[]).includes(code);
}

export function isSerialLoadingFailCode(code: LoadingFailCode): boolean {
  return !isBridgeTokenFailCode(code) && !isBridgeRoomFailCode(code);
}

/** 并行桥步骤可多选；同组 / 串行组内互斥；桥与串行互斥 */
export function togglePreviewLoadingFailMocks(
  mocks: readonly LoadingFailCode[],
  code: LoadingFailCode,
  on: boolean,
): LoadingFailCode[] {
  if (!on) return mocks.filter((c) => c !== code);

  if (isBridgeTokenFailCode(code)) {
    return [
      ...mocks.filter((c) => isBridgeRoomFailCode(c)),
      code,
    ];
  }

  if (isBridgeRoomFailCode(code)) {
    return [
      ...mocks.filter((c) => isBridgeTokenFailCode(c)),
      code,
    ];
  }

  return [code];
}

function mockStepStatus(code: LoadingFailCode): LoadingCheckStatus {
  return isBootTimeoutCode(code) ? 'timeout' : 'failed';
}

export interface PreviewLoadingFailState {
  primaryCode: LoadingFailCode | null;
  overrides: LoadingCheckOverrides;
  stepErrorCodes: LoadingStepErrorCodes;
}

/** Preview 多选 Mock → 与 App 并行/串行失败展示对齐 */
export function resolvePreviewLoadingFailState(
  mocks: readonly LoadingFailCode[],
): PreviewLoadingFailState {
  if (!mocks.length) {
    return { primaryCode: null, overrides: {}, stepErrorCodes: {} };
  }

  const tokenMocks = mocks.filter(isBridgeTokenFailCode);
  const roomMocks = mocks.filter(isBridgeRoomFailCode);
  const serialMocks = mocks.filter((c) => !isBridgeTokenFailCode(c) && !isBridgeRoomFailCode(c));

  const pick = (list: LoadingFailCode[]) => list[list.length - 1]!;

  const overrides: LoadingCheckOverrides = {};
  const stepErrorCodes: LoadingStepErrorCodes = {};

  if (tokenMocks.length) {
    const code = pick(tokenMocks);
    overrides.bridge_token = mockStepStatus(code);
    stepErrorCodes.bridge_token = code;
  } else if (roomMocks.length) {
    overrides.bridge_token = 'passed';
  }

  if (roomMocks.length) {
    const code = pick(roomMocks);
    overrides.bridge_room = mockStepStatus(code);
    stepErrorCodes.bridge_room = code;
  }

  if (serialMocks.length) {
    const serialPrimary = serialMocks[0]!;

    overrides.bridge_token = 'passed';
    overrides.bridge_room = 'passed';

    for (const [key, status] of Object.entries(inferLoadingCheckOverrides(serialPrimary))) {
      const stepId = key as LoadingCheckStepId;
      if (overrides[stepId] == null) overrides[stepId] = status;
    }
    Object.assign(stepErrorCodes, inferStepErrorCodes(serialPrimary, overrides));

    return { primaryCode: serialPrimary, overrides, stepErrorCodes };
  }

  const primaryCode = tokenMocks.length ? pick(tokenMocks) : pick(roomMocks);

  return { primaryCode, overrides, stepErrorCodes };
}

/** Preview Mock 等无运行时 stepErrorCodes 时，按 failCode + overrides 推断逐步错误码 */
export function inferStepErrorCodes(
  failCode: string | null | undefined,
  overrides?: LoadingCheckOverrides | null,
): LoadingStepErrorCodes {
  const code = (LOADING_FAIL_CODES as readonly string[]).includes(failCode ?? '')
    ? (failCode as LoadingFailCode)
    : null;
  if (!code) return {};

  const merged = { ...inferLoadingCheckOverrides(code), ...overrides };
  const out: LoadingStepErrorCodes = {};

  if (merged.bridge_token === 'failed' && merged.bridge_room === 'failed' && code === 'sim_userid_missing') {
    out.bridge_token = 'sim_userid_missing';
    out.bridge_room = 'sim_room_missing';
    return out;
  }

  if (merged.bridge_token === 'failed') {
    if (
      code === 'sim_userid_missing' ||
      code === 'bridge_token_timeout' ||
      code === 'bridge_token_callback_error' ||
      code === 'bridge_token_empty' ||
      code === 'bridge_unavailable' ||
      code === 'boot_timeout_bridge_token'
    ) {
      out.bridge_token = code;
    }
  }

  if (merged.bridge_room === 'failed') {
    if (
      code === 'sim_room_missing' ||
      code === 'bridge_room_timeout' ||
      code === 'bridge_room_callback_error' ||
      code === 'bridge_room_empty' ||
      code === 'boot_timeout_bridge_room'
    ) {
      out.bridge_room = code;
    }
  }

  const failAt = LOADING_FAIL_STEP_INDEX[code];
  const stepId = LOADING_CHECK_STEPS[failAt]?.id;
  if (stepId && !out[stepId]) {
    out[stepId] = code;
  }

  return out;
}

/**
 * - 并行步骤（token / roomId）：优先用 overrides 反映各自实际结果
 * - 串行步骤：前面已通过 + 当前失败 + 后面未做
 * - boot_timeout_*：前面串行步骤已通过 + 当前步 timeout + 后面 pending（override 可补充并行项）
 */
export function resolveLoadingCheckRows(
  failCode: string | null | undefined,
  overrides?: LoadingCheckOverrides | null,
): LoadingCheckRow[] {
  const code = (LOADING_FAIL_CODES as readonly string[]).includes(failCode ?? '')
    ? (failCode as LoadingFailCode)
    : null;
  const mergedOverrides: LoadingCheckOverrides = {
    ...inferLoadingCheckOverrides(code),
    ...overrides,
  };
  const failAt = code != null ? LOADING_FAIL_STEP_INDEX[code] : -1;
  const bootTimeout = isBootTimeoutCode(code);

  return LOADING_CHECK_STEPS.map((step, index) => {
    if (mergedOverrides[step.id]) {
      return { id: step.id, label: step.label, status: mergedOverrides[step.id]! };
    }

    let status: LoadingCheckStatus = 'pending';
    if (failAt < 0) {
      status = 'pending';
    } else if (bootTimeout) {
      if (index < failAt) {
        status = 'passed';
      } else if (index === failAt) {
        status = 'timeout';
      }
    } else if (index < failAt) {
      status = 'passed';
    } else if (index === failAt) {
      status = 'failed';
    }
    return { id: step.id, label: step.label, status };
  });
}

/** 阶段总超时时，按当前步骤生成错误码 */
export function bootTimeoutCodeForStep(stepId: LoadingCheckStepId): LoadingFailCode {
  switch (stepId) {
    case 'bridge_token':
      return 'boot_timeout_bridge_token';
    case 'bridge_room':
      return 'boot_timeout_bridge_room';
    case 'time_sync':
      return 'boot_timeout_time_sync';
    case 'im_token':
      return 'boot_timeout_im_token';
    case 'sync':
      return 'boot_timeout_sync';
  }
}
