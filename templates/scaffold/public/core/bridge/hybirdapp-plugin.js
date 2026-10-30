/**
 * HybirdApp JavaScript 插件
 * 将AppBridgeService的所有方法注入到window.hybirdapp中
 * 支持通过window.hybirdapp.方法名调用
 */

(function (window) {
	'use strict';

	// 超时错误信息
	var timeoutErrorMessage = {
		errno: 1,
		error: 'AppBridge timeout message',
		api: '',
	};

	/**
	 * AppBridge 单次task
	 */
	function AppBridgeTask(data, taskId, callBack, retry, hold) {
		retry = retry || -1;
		hold = hold || false;
		this.taskId = 1;
		this.callBack = undefined;
		this.callBackName = '';
		this.param = { api: '' };
		this.retry = -1;
		this.retryInterval = 0;
		this.timer = null;
		this.timeOut = 3000;
		this.isTimeOut = false;
		this.hold = false;

		this.createBridge(data, taskId, callBack, retry, hold);
	}

	AppBridgeTask.prototype.createBridge = function (req, taskId, callBack, retry, hold) {
		retry = retry || -1;
		hold = hold || false;
		this.taskId = taskId;
		this.callBack = callBack;
		this.retry = retry;
		this.hold = hold;

		var api = req.api.toString();
		var namePrefix = 'cb_' + api.split('.').pop() + '_';
		this.callBackName = namePrefix + this.taskId;

		this.deleteCallBack();

		req.callback = this.callBackName;
		window[this.callBackName] = this.implementCallBack.bind(this);

		this.retryInterval = 0;
		this.isTimeOut = false;
		this.param = {};
		for (var key in this.param) {
			if (this.param.hasOwnProperty(key)) {
				this.param[key] = this.param[key];
			}
		}
		for (var reqKey in req) {
			if (req.hasOwnProperty(reqKey)) {
				this.param[reqKey] = req[reqKey];
			}
		}
		this.interactive(this.param);
	};

	AppBridgeTask.prototype.interactive = function (req) {
		if (window.hasOwnProperty('hg')) {
			window.hg.call(JSON.stringify(req));
		} else if (window.hasOwnProperty('webkit')) {
			window.webkit.messageHandlers.call.postMessage(JSON.stringify(req));
		} else {
			this.clearTimer();
			return;
		}
	};

	AppBridgeTask.prototype.implementCallBack = function (jsonStr) {
		if (this.callBack) {
			var appData = JSON.parse(jsonStr);
			this.callBack(appData);
			if (!this.param.clickCallback && !this.hold) {
				this.callBack = undefined;
			}
		}
		this.deleteCallBack();
	};

	AppBridgeTask.prototype.deleteCallBack = function () {
		if (window.hasOwnProperty(this.callBackName) && !this.hold) {
			delete window[this.callBackName];
		}
	};

	AppBridgeTask.prototype.createTimer = function () {
		var self = this;
		this.clearTimer();
		this.timer = window.setTimeout(function () {
			self.retryInterval++;
			self.resend();
			self.overtime();
			if (!self.isTimeOut) {
				self.createTimer();
			} else {
				self.clearTimer();
			}
		}, 1000);
	};

	AppBridgeTask.prototype.resend = function () {
		if (this.retry < 0 || this.retryInterval !== 2) {
			return;
		}
		this.retryInterval = 0;
		this.retry--;
		if (this.retryInterval <= this.retry) {
			this.interactive(this.param);
		}
	};

	AppBridgeTask.prototype.overtime = function () {
		if (this.retry >= 0 || this.param.clickCallback) {
			return;
		}
		if (this.retryInterval >= this.timeOut / 1000 && window[this.callBackName]) {
			this.isTimeOut = true;
			this.retryInterval = 0;
			var error = {};
			for (var key in timeoutErrorMessage) {
				if (timeoutErrorMessage.hasOwnProperty(key)) {
					error[key] = timeoutErrorMessage[key];
				}
			}
			error.api = this.param.api;
			this.implementCallBack(JSON.stringify(error));
		}
	};

	AppBridgeTask.prototype.clearTimer = function () {
		if (this.timer) {
			clearTimeout(this.timer);
		}
		this.timer = null;
	};

	AppBridgeTask.prototype.remove = function () {
		this.clearTimer();
		this.callBack = undefined;
		if (window.hasOwnProperty(this.callBackName)) {
			delete window[this.callBackName];
		}
	};

	/**
	 * app桥交互服务
	 */
	function AppBridge() {
		this.retryDefault = -1;
		this.taskId = 1;
		this.archvieTaskMap = {};
	}

	AppBridge.prototype.run = function (req, retry, isCallback) {
		retry = retry || this.retryDefault;
		isCallback = isCallback !== undefined ? isCallback : true;
		this.taskId++;
		var self = this;
		return new Promise(function (resolve, reject) {
			var callback;
			if (isCallback) {
				callback = function (res) {
					if (res && (res.errno === 0 || res.errno === 200)) {
						if (req.clickCallback) {
							req.clickCallback(res);
						}
						resolve(res);
					}
					reject(res);
				};
			}
			new AppBridgeTask(req, self.taskId, callback, retry);
		});
	};

	AppBridge.prototype.archiveRun = function (req, callback) {
		this.taskId++;
		var task = new AppBridgeTask(req, this.taskId, callback, -1, true);
		this.archvieTaskMap[req.api] = task;
	};

	AppBridge.prototype.archiveTaskRemove = function (req) {
		var task = this.archvieTaskMap[req.api];
		if (task && task.interactive) {
			task.interactive(req);
		}
		if (task) {
			task.remove();
			delete this.archvieTaskMap[req.api];
		}
	};

	/**
	 * 主服务类
	 */
	function HybirdAppService() {
		this.bridge = new AppBridge();
		this.appGoBackSucceed = null;
		this.appGoBackFail = null;
		this._interceptBackCustom = null;
		this._interceptBackCustomClear = true;
	}

	HybirdAppService.prototype.inApp = function (tag) {
		tag = tag || 'loong';
		return navigator.userAgent.toLowerCase().indexOf(tag) > -1;
	};

	/**
	 * 获取token
	 * @public
	 * @method  getToken
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: number
	 *   error: string
	 *   data:{
	 *       token: string
	 *     }
	 *  }
	 */
	HybirdAppService.prototype.getToken = function () {
		var data = {
			api: 'com.heartgo.loong.getToken',
		};
		return this.bridge.run(data, 3);
	};

	/**
	 * 复制
	 * @public
	 * @method copy
	 * @param {string} textStr 被复制文本
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 复制web页文本
	 */
	HybirdAppService.prototype.copy = function (textStr) {
		var data = {
			api: 'com.heartgo.loong.copy',
			data: {
				text: textStr,
			},
		};
		return this.bridge.run(data, this.bridge.retryDefault, false);
	};

	/**
	 * 关闭页面
	 * @public
	 * @method finish
	 */
	HybirdAppService.prototype.finish = function () {
		var data = {
			api: 'com.heartgo.loong.finish',
		};
		return this.bridge.run(data, this.bridge.retryDefault, false);
	};

	/**
	 * 告知H5当前所在语音房的房间信息
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: number
	 *   error: string
	 *   data: {
	 *     roomId: number
	 *     roomCode: number
	 *     name: string
	 *   }
	 * }
	 */
	HybirdAppService.prototype.voiceRoomInfo = function () {
		var data = {
			api: 'com.heartgo.loong.voiceRoomInfo',
		};
		return this.bridge.run(data);
	};

	/**
	 * 查询当前用户在房间内的身份
	 * @since Loong 1.7.10
	 * @public
	 * @method queryRoleInRoom
	 * @param {string} roomId 房间id
	 * @param {string} roomType 房间类型 normal 普通房间 | chatRoom 语聊房
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: (integer), // 0 成功 | 1 失败（如果当前 App 不在指定的房间，会出现失败）
	 *   error: (string),
	 *   data: {
	 *     roomId: (string), // 房间id
	 *     roomType: (string), // 房间类型 normal 普通房间 | chatRoom 语聊房
	 *     role: (string) // owner 房主 | admin 管理员 | member 用户
	 *   }
	 * }
	 */
	HybirdAppService.prototype.queryRoleInRoom = function (roomId, roomType) {
		var data = {
			api: 'com.heartgo.loong.queryRoleInRoom',
			data: {
				roomId: roomId,
				roomType: roomType || 'chatRoom',
			},
		};
		return this.bridge.run(data);
	};

	/**
	 * 播放音频
	 * @since Loong 1.7.10
	 * @public
	 * @method playRtcAudio
	 * @param {string} roomId 房间id
	 * @param {string} roomType 房间类型 normal 普通房间 | chatRoom 语聊房
	 * @param {number} musicId 音频id 同一个id同时只能播放1个音频，开始播放后所有操作都依赖于音频id
	 * @param {string} url 音频url
	 * @param {number} loop 是否循环播放 0 不循环 | 1 循环
	 * @param {number} publish 是否发布到群组 0 不发布 | 1 发布
	 * @param {number} volume 播放音量 0-100
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 如果当前用户不是席位用户，播放音频无法进行发布
	 * 回调参数：
	 * @example
	 * {
	 *   errno: (integer), // 0 成功 | 1 失败（如果当前 App 没有 rtc 模块，会返回失败，此时需要 web 自己进行播放）
	 *   error: (string),
	 *   data: {
	 *     roomId: (string), // 房间id
	 *     roomType: (string), // 房间类型 normal 普通房间 | chatRoom 语聊房
	 *     musicId: (integer) // 音频id
	 *   }
	 * }
	 */
	HybirdAppService.prototype.playRtcAudio = function (roomId, roomType, musicId, url, loop, publish, volume) {
		var data = {
			api: 'com.heartgo.loong.playRtcAudio',
			data: {
				roomId: roomId,
				roomType: roomType || 'chatRoom',
				musicId: musicId,
				url: url,
				loop: loop,
				publish: publish,
				volume: volume,
			},
		};
		return this.bridge.run(data);
	};

	/**
	 * 停止音频
	 * @since Loong 1.7.10
	 * @public
	 * @method finishRtcAudio
	 * @param {string} roomId 房间id
	 * @param {string} roomType 房间类型 normal 普通房间 | chatRoom 语聊房
	 * @param {number} musicId 音频id 同一个id同时只能播放1个音频，开始播放后所有操作都依赖于音频id
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: (integer), // 0 成功 | 1 失败（如果当前 App 没有 rtc 模块，会返回失败，此时需要 web 自己进行播放）
	 *   error: (string),
	 *   data: {
	 *     roomId: (string), // 房间id
	 *     roomType: (string), // 房间类型 normal 普通房间 | chatRoom 语聊房
	 *     musicId: (integer) // 音频id
	 *   }
	 * }
	 */
	HybirdAppService.prototype.finishRtcAudio = function (roomId, roomType, musicId) {
		var data = {
			api: 'com.heartgo.loong.finishRtcAudio',
			data: {
				roomId: roomId,
				roomType: roomType || 'chatRoom',
				musicId: musicId,
			},
		};
		return this.bridge.run(data);
	};

	/**
	 * 修改音频音量
	 * @since Loong 1.7.10
	 * @public
	 * @method setRtcAudioVolume
	 * @param {string} roomId 房间id
	 * @param {string} roomType 房间类型 normal 普通房间 | chatRoom 语聊房
	 * @param {number} musicId 音频id 同一个id同时只能播放1个音频，开始播放后所有操作都依赖于音频id
	 * @param {number} volume 播放音量 0-100
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: (integer), // 0 成功 | 1 失败（如果当前 App 没有 rtc 模块，会返回失败，此时需要 web 自己进行播放）
	 *   error: (string),
	 *   data: {
	 *     roomId: (string), // 房间id
	 *     roomType: (string), // 房间类型 normal 普通房间 | chatRoom 语聊房
	 *     musicId: (integer) // 音频id（对应传入的 musicId）
	 *   }
	 * }
	 */
	HybirdAppService.prototype.setRtcAudioVolume = function (roomId, roomType, musicId, volume) {
		var data = {
			api: 'com.heartgo.loong.setRtcAudioVolume',
			data: {
				roomId: roomId,
				roomType: roomType || 'chatRoom',
				musicId: musicId,
				volume: volume,
			},
		};
		return this.bridge.run(data);
	};

	/**
	 * 获取当前麦克风状态
	 * @since Loong 1.7.10
	 * @public
	 * @method queryMicState
	 * @param {string} roomId 房间id
	 * @param {string} roomType 房间类型 normal 普通房间 | chatRoom 语聊房
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: (integer), // 0 成功 | 1 失败（如果当前不是席位用户，会报出错误）
	 *   error: (string),
	 *   data: {
	 *     roomId: (string), // 房间id
	 *     roomType: (string), // 房间类型 normal 普通房间 | chatRoom 语聊房
	 *     enabled: (integer), // 1 开启 | 0 关闭
	 *     voiceMode: (integer) // 0 全部频道 | 1 组队频道
	 *   }
	 * }
	 */
	HybirdAppService.prototype.queryMicState = function (roomId, roomType) {
		var data = {
			api: 'com.heartgo.loong.queryMicState',
			data: {
				roomId: roomId,
				roomType: roomType || 'chatRoom',
			},
		};
		return this.bridge.run(data);
	};

	/**
	 * 切换麦克风状态
	 * @since Loong 1.7.10
	 * @public
	 * @method switchMicState
	 * @param {string} roomId 房间id
	 * @param {string} roomType 房间类型 normal 普通房间 | chatRoom 语聊房
	 * @param {number} enabled 1 开启 | 0 关闭
	 * @param {number} voiceMode 0 全部频道 | 1 组队频道
	 * @param {number} isUserOperate 是否是用户操作 0 不是 | 1 是
	 * @param {number} needSendIm 是否需要发送 IM 0 不是 | 1 是（@since Loong 1.7.36）
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: (integer), // 0 成功 | 1 失败（如果当前不是席位用户，会报出错误）
	 *   error: (string),
	 *   data: {
	 *     roomId: (string), // 房间id
	 *     roomType: (string), // 房间类型 normal 普通房间 | chatRoom 语聊房
	 *     enabled: (integer), // 1 开启 | 0 关闭
	 *     voiceMode: (integer) // 0 全部频道 | 1 组队频道
	 *   }
	 * }
	 */
	HybirdAppService.prototype.switchMicState = function (roomId, roomType, enabled, voiceMode, isUserOperate, needSendIm) {
		var data = {
			api: 'com.heartgo.loong.switchMicState',
			data: {
				roomId: roomId,
				roomType: roomType || 'chatRoom',
				enabled: enabled,
				voiceMode: voiceMode || 0,
				isUserOperate: isUserOperate,
				needSendIm: needSendIm,
			},
		};
		return this.bridge.run(data);
	};

	/**
	 * 打开用户面板
	 * @since Loong 1.7.36
	 * @public
	 * @method personalPanel
	 * @param {string} userId 用户id
	 * @param {string} userInfo 用户的信息 json 字符串
	 * @param {string} from 当前用户面板打开的页面的来源
	 * @param {number} followSource 当前用户关注来源
	 * @returns {Promise<AppResponse>}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   errno: (integer), // 0 成功 | 1 失败（如果当前不是席位用户，会报出错误）
	 *   error: (string)
	 * }
	 */
	HybirdAppService.prototype.personalPanel = function (userId, userInfo, from, followSource) {
		var data = {
			api: 'com.heartgo.loong.personalPanel',
			data: {
				userId: userId,
				userInfo: typeof userInfo === 'string' ? userInfo : JSON.stringify(userInfo || {}),
				from: from,
				followSource: followSource,
			},
		};
		return this.bridge.run(data);
	};

	// 分割线，以下是web的方法======================================================================

	/**
	 * 进入前台事件回调
	 * @param {() => void} back 回调
	 * @returns {void}
	 * @memberof AppServices
	 */
	HybirdAppService.prototype.willEnterForeground = function (back) {
		if (!back) {
			return;
		}
		window['willEnterForeground'] = back;
	};

	/**
	 * 进入后台事件回调
	 * @param {() => void} back 回调
	 * @returns {void}
	 * @memberof AppServices
	 */
	HybirdAppService.prototype.didEnterBackground = function (back) {
		if (!back) {
			return;
		}
		window['didEnterBackground'] = back;
	};

	/**
	 * (仅 Android)页面恢复事件
	 * @param {() => void} back 回调
	 * @returns {void}
	 * @memberof AppServices
	 * @example
	 * Android 生命周期：
	 * 创建 → 前台 (willEnterForeground) → 恢复 (willResume) → 暂停 (willPause) → 后台 (didEnterBackground) → 销毁
	 */
	HybirdAppService.prototype.willResume = function (back) {
		if (!back) {
			return;
		}
		window['willResume'] = back;
	};

	/**
	 * (仅Android)页面暂停事件回调
	 * @param {() => void} back 回调
	 * @returns {void}
	 * @memberof AppServices
	 */
	HybirdAppService.prototype.willPause = function (back) {
		if (!back) {
			return;
		}
		window['willPause'] = back;
	};

	/**
	 * 游戏 IM 消息透传
	 * @param {() => void} back 回调
	 * @returns {void}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 * {
	 *   // im原始json数据
	 * }
	 */
	HybirdAppService.prototype.im = function (back) {
		if (!back) {
			return;
		}
		window['im'] = function (data) {
			back(data);
		};
	};

	/**
	 * 获取设备信息
	 * @param {*} back
	 * @returns {void}
	 * @memberof AppServices
	 * @description
	 * 回调参数：
	 * @example
	 *	{
	 *     timestamp: number, // 本地校准过的时间戳，毫秒
	 *     windowIns: { // 屏幕安全外间距， 单位 px。
	 *       top: number
	 *       left: number
	 *       bottom: number
	 *       right: number
	 *     }
	 *   }
	 */
	HybirdAppService.prototype.onAIGameDevice = function (back) {
		if (!back) {
			return;
		}
		window['onAIGameDevice'] = function (data) {
			back(data);
		};
	};

	// 创建全局实例并注入到window.hybirdapp
	if (!window.hybirdapp) {
		window.hybirdapp = new HybirdAppService();
	}

	// 导出到模块系统（如果支持）
	if (typeof module !== 'undefined' && module.exports) {
		module.exports = HybirdAppService;
	}
})(typeof window !== 'undefined' ? window : this);
