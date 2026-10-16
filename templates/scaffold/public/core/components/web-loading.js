/**
 * Web Loading组件 - 通用加载动画组件
 * 功能：显示/隐藏加载动画（转圈；可选文案）
 * 挂载：可指定 mountRoot（与 toast/alert 同口径）；未指定时挂 document.body（居中 fixed）
 *
 * API：
 *   showLoading()
 *   showLoading('加载中…')
 *   showLoading({ message: '加载中…', mountRoot: el })
 *   hideLoading()
 *   hideLoading(mountRoot)
 */

(function (window) {
    'use strict';

    const BODY_LOADING_ID = 'web-loading-container';
    const MOUNT_LOADING_ATTR = 'data-web-loading-container';
    let BODY_INSTANCE = null;

    function ensureSpinKeyframes() {
        if (document.getElementById('loading-spin-keyframes')) return;
        const style = document.createElement('style');
        style.id = 'loading-spin-keyframes';
        style.textContent =
            '@keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}';
        document.head.appendChild(style);
    }

    function parseShowArgs(messageOrOptions) {
        var message = '';
        var mountRoot = null;
        if (typeof messageOrOptions === 'string') {
            message = messageOrOptions;
        } else if (messageOrOptions && typeof messageOrOptions === 'object') {
            message = typeof messageOrOptions.message === 'string' ? messageOrOptions.message : '';
            if (messageOrOptions.mountRoot instanceof HTMLElement) {
                mountRoot = messageOrOptions.mountRoot;
            }
        }
        return { message: message, mountRoot: mountRoot };
    }

    function getOrCreateBodyContainer() {
        var container = document.getElementById(BODY_LOADING_ID);
        if (!container) {
            container = document.createElement('div');
            container.id = BODY_LOADING_ID;
            container.className = 'loading-overlay';
            container.setAttribute('data-testid', 'el-web-loading');
            Object.assign(container.style, {
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: '10040',
                opacity: '0',
                visibility: 'hidden',
            });
            document.body.appendChild(container);
        }
        return container;
    }

    function getOrCreateMountContainer(mountRoot) {
        var container = mountRoot.querySelector('[' + MOUNT_LOADING_ATTR + ']');
        if (!container) {
            container = document.createElement('div');
            container.setAttribute(MOUNT_LOADING_ATTR, '');
            container.className = 'loading-overlay';
            container.setAttribute('data-testid', 'el-web-loading');
            Object.assign(container.style, {
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: '10040',
                opacity: '0',
                visibility: 'hidden',
            });
            var pos = window.getComputedStyle(mountRoot).position;
            if (!pos || pos === 'static') {
                mountRoot.style.position = 'relative';
            }
            mountRoot.appendChild(container);
        }
        return container;
    }

    function createLoadingContent(message) {
        ensureSpinKeyframes();

        const content = document.createElement('div');
        content.className = 'loading-content';
        Object.assign(content.style, {
            background: 'rgba(0, 0, 0, 1)',
            borderRadius: '16px',
            padding: '28px 28px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            width: 'fit-content',
            minWidth: '0',
            maxWidth: 'none',
        });

        const spinner = document.createElement('div');
        spinner.className = 'loading-spinner';
        Object.assign(spinner.style, {
            width: '40px',
            height: '40px',
            border: '3px solid rgba(255, 255, 255, 0.2)',
            borderTop: '3px solid #ffffff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto',
            display: 'block',
            flexShrink: '0',
        });
        content.appendChild(spinner);

        if (message) {
            const text = document.createElement('p');
            text.className = 'loading-message';
            text.setAttribute('data-testid', 'el-web-loading-text');
            text.textContent = message;
            Object.assign(text.style, {
                margin: '14px 0 0',
                fontSize: '14px',
                lineHeight: '1.4',
                color: 'rgba(255, 255, 255, 0.9)',
                textAlign: 'center',
                whiteSpace: 'pre-wrap',
            });
            content.appendChild(text);
        }

        return content;
    }

    function renderInto(container, message) {
        container.innerHTML = '';
        container.appendChild(createLoadingContent(message));
        container.style.opacity = '1';
        container.style.visibility = 'visible';
        return container;
    }

    window.showLoading = function (messageOrOptions) {
        var parsed = parseShowArgs(messageOrOptions);
        var message = parsed.message;
        var mountRoot = parsed.mountRoot;

        if (mountRoot) {
            var mountContainer = getOrCreateMountContainer(mountRoot);
            return renderInto(mountContainer, message);
        }

        var bodyContainer = getOrCreateBodyContainer();
        BODY_INSTANCE = bodyContainer;
        return renderInto(bodyContainer, message);
    };

    window.hideLoading = function (mountRoot) {
        if (mountRoot instanceof HTMLElement) {
            var mounted = mountRoot.querySelector('[' + MOUNT_LOADING_ATTR + ']');
            if (!mounted) return;
            mounted.style.opacity = '0';
            mounted.style.visibility = 'hidden';
            mounted.innerHTML = '';
            if (mounted.parentNode) {
                mounted.parentNode.removeChild(mounted);
            }
            return;
        }

        var container = document.getElementById(BODY_LOADING_ID);
        if (!container || !BODY_INSTANCE) {
            return;
        }
        container.style.opacity = '0';
        container.style.visibility = 'hidden';
        container.innerHTML = '';
        BODY_INSTANCE = null;
    };
})(typeof window !== 'undefined' ? window : this);
