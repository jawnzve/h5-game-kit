/**
 * HTTP 配置 — 按页面 hostname 选环境（见 kit LOCAL-SERVER-SPEC.md）
 * 游戏服与资料网关预设暂固定为当前这套环境，新建游戏沿用，不要改成别的项目地址。
 * userApiBase 只留作对照。玩家页不再用它查资料，由游戏服按环境去查。
 * 私网 / localhost → local（本机 :4000）。
 */
function _localApiBase() {
  var hostname = (typeof location !== 'undefined' && location.hostname) || 'localhost';
  if (!hostname || hostname === '127.0.0.1') hostname = 'localhost';
  return 'http://' + hostname + ':4000';
}

var HTTP_DOMAIN_ENV_PRESETS = {
  local: {
    apiBase: _localApiBase(),
    userApiBase: '',
    signKey: 'local-dev-sign-key',
    trackLogUrl: '',
    name: 'LOCAL',
  },
  'small-test': {
    apiBase: 'https://chanpin-yongyan-h5-game-server-yongyan.small-test.haochang.tv',
    userApiBase: 'https://chanpin-wanfa-proxy.small-test.haochang.tv',
    signKey: '41a939289369cc56dcc80d8f0df66759',
    trackLogUrl: 'https://logstar-server.test.qniqni.com/api/web/event',
    name: 'SMALL-TEST',
  },
  audit: {
    apiBase: 'https://h5-game-server-yongyan-audit.qniqni.com',
    userApiBase: 'https://chanpin-wanfa-proxy.audit.qniqni.com',
    signKey: '051ca4deba99267dcf4ef343ebcdbe2c',
    trackLogUrl: 'https://logstar-server.qniqni.com/api/web/event',
    name: 'AUDIT',
  },
  prod: {
    apiBase: 'https://h5-game-server-yongyan.qniqni.com',
    userApiBase: 'https://h5-online-game.qniqni.com',
    signKey: '051ca4deba99267dcf4ef343ebcdbe2c',
    trackLogUrl: 'https://logstar-server.qniqni.com/api/web/event',
    name: 'PROD',
  },
};

function _clonePreset(key) {
  var p = HTTP_DOMAIN_ENV_PRESETS[key];
  if (!p) return null;
  return {
    apiBase: p.apiBase,
    userApiBase: p.userApiBase || '',
    signKey: p.signKey,
    trackLogUrl: p.trackLogUrl,
    name: p.name,
  };
}

function _hostMatchesEnvSegment(hostname, segment) {
  if (!hostname || !segment) return false;
  return hostname.indexOf(segment) !== -1 || hostname.indexOf(segment.slice(1) + '.') === 0;
}

/** 审核域名两种写法：xxx.audit.qniqni.com、xxx-audit.qniqni.com */
function _isAuditHost(hostname) {
  if (!hostname) return false;
  return hostname.indexOf('.audit') !== -1 || hostname.indexOf('-audit.') !== -1;
}

function _isQniqniProdHost(hostname) {
  if (!hostname || !/qniqni\.com$/i.test(hostname)) return false;
  if (_isAuditHost(hostname)) return false;
  if (_hostMatchesEnvSegment(hostname, '.small-test')) return false;
  return true;
}

function _isPrivateLanHost(hostname) {
  if (!hostname) return false;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
  if (/^10\.\d+\.\d+\.\d+$/.test(hostname)) return true;
  if (/^192\.168\.\d+\.\d+$/.test(hostname)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(hostname)) return true;
  return false;
}

function _resolveEnvByLocation() {
  var hostname = (typeof location !== 'undefined' && location.hostname) || '';

  try {
    var search = (typeof location !== 'undefined' && location.search) || '';
    var params = typeof URLSearchParams !== 'undefined' ? new URLSearchParams(search) : null;
    var forceKey = params && params.get('http_env');
    if (forceKey && HTTP_DOMAIN_ENV_PRESETS[forceKey]) {
      return { env: _clonePreset(forceKey), matched: 'url:http_env=' + forceKey };
    }

    if (_hostMatchesEnvSegment(hostname, '.small-test')) {
      return { env: _clonePreset('small-test'), matched: 'host:.small-test' };
    }
    if (_isAuditHost(hostname)) {
      return { env: _clonePreset('audit'), matched: 'host:audit' };
    }
    if (_isQniqniProdHost(hostname)) {
      return { env: _clonePreset('prod'), matched: 'host:qniqni.com' };
    }
    if (_isPrivateLanHost(hostname)) {
      return { env: _clonePreset('local'), matched: 'host:local→local-api' };
    }

    return { env: _clonePreset('small-test'), matched: 'fallback:small-test' };
  } catch (e) {
    return { env: _clonePreset('small-test'), matched: 'error:' + String(e) };
  }
}

var _picked = _resolveEnvByLocation();
var httpConfig = { currentEnv: _picked.env };

if (typeof console !== 'undefined' && console.log) {
  console.log(
    '[http-config] ' +
      httpConfig.currentEnv.name +
      ' | ' +
      _picked.matched +
      ' | apiBase: ' +
      httpConfig.currentEnv.apiBase
  );
}

if (typeof window !== 'undefined') {
  window.httpConfig = httpConfig;
  window.HTTP_DOMAIN_ENV_PRESETS = HTTP_DOMAIN_ENV_PRESETS;
  window.HTTP_DOMAIN_ENV_CONFIG = { environments: HTTP_DOMAIN_ENV_PRESETS };
}
