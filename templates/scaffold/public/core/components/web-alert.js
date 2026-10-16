/**
 * Web Alert组件 - 通用模态对话框组件
 * 样式：白底黑字
 * 功能：模态对话框，支持自定义标题、消息、错误码、按钮和回调
 * 挂载：可指定 mountRoot（与 toast 同口径）；未指定时优先 [data-toast-root]，否则 document.body
 */

(function (window) {
    'use strict';

    const ALERT_CONTAINER_ATTR = 'data-web-alert-container';

    function getAlertMountRoot(explicitRoot) {
        if (explicitRoot instanceof HTMLElement) return explicitRoot;
        var root = document.querySelector('[data-toast-root]');
        return root instanceof HTMLElement ? root : document.body;
    }

    function getOrCreateAlertContainer(mountRoot) {
        var container = mountRoot.querySelector('[' + ALERT_CONTAINER_ATTR + ']');
        var onBody = mountRoot === document.body;
        if (!container) {
            container = document.createElement('div');
            container.setAttribute(ALERT_CONTAINER_ATTR, '');
            if (!onBody) {
                var pos = window.getComputedStyle(mountRoot).position;
                if (!pos || pos === 'static') {
                    mountRoot.style.position = 'relative';
                }
            }
            mountRoot.appendChild(container);
        }
        Object.assign(container.style, {
            position: onBody ? 'fixed' : 'absolute',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            background: 'rgba(0, 0, 0, 0.7)',
            zIndex: '10060',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            opacity: '0',
            transition: 'opacity 0.2s ease-in-out',
            boxSizing: 'border-box',
        });
        return container;
    }

    function createAlertDialog(title, message, buttons, onBody, errorCode) {
        var dialog = document.createElement('div');
        dialog.className = 'web-alert-dialog';

        Object.assign(dialog.style, {
            background: 'white',
            borderRadius: '8px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            maxWidth: '320px',
            width: '90%',
            maxHeight: onBody ? '80vh' : '80%',
            overflow: 'hidden',
            transform: 'scale(0.8)',
            transition: 'transform 0.2s ease-in-out',
        });

        if (title) {
            var titleEl = document.createElement('div');
            titleEl.textContent = title;
            Object.assign(titleEl.style, {
                padding: '20px 16px 8px 16px',
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#333',
                textAlign: 'center',
                whiteSpace: 'pre-line',
            });
            dialog.appendChild(titleEl);
        }

        if (errorCode) {
            var codeEl = document.createElement('div');
            codeEl.className = 'web-alert-error-code';
            codeEl.setAttribute('data-testid', 'el-web-alert-error-code');
            codeEl.textContent = 'error: ' + String(errorCode);
            Object.assign(codeEl.style, {
                padding: '0 16px 4px 16px',
                fontSize: '12px',
                lineHeight: '1.4',
                color: '#999',
                textAlign: 'center',
                wordBreak: 'break-all',
            });
            dialog.appendChild(codeEl);
        }

        var messageEl = document.createElement('div');
        messageEl.textContent = message;
        Object.assign(messageEl.style, {
            padding: '8px 16px 20px 16px',
            fontSize: '14px',
            lineHeight: '1.5',
            color: '#666',
            textAlign: 'center',
            wordWrap: 'break-word',
            whiteSpace: 'pre-line',
        });
        dialog.appendChild(messageEl);

        var buttonArea = document.createElement('div');
        Object.assign(buttonArea.style, {
            display: 'flex',
            borderTop: '1px solid #eee',
        });

        buttons.forEach(function (buttonText, index) {
            var button = document.createElement('button');
            button.textContent = buttonText;

            Object.assign(button.style, {
                flex: '1',
                padding: '14px',
                border: 'none',
                background: 'white',
                color: '#007AFF',
                fontSize: '15px',
                cursor: 'pointer',
                transition: 'background-color 0.2s ease-in-out',
            });

            if (index > 0) {
                button.style.borderLeft = '1px solid #eee';
            }

            if (index === buttons.length - 1) {
                button.style.fontWeight = 'bold';
            }

            button.addEventListener('mouseenter', function () {
                button.style.backgroundColor = '#f0f0f0';
            });
            button.addEventListener('mouseleave', function () {
                button.style.backgroundColor = 'white';
            });

            buttonArea.appendChild(button);
        });

        dialog.appendChild(buttonArea);
        return { dialog: dialog, buttons: buttonArea.children };
    }

    window.showAlert = function (title, message, buttons, callback, mountRoot) {
        var dismissOnMask = true;
        var errorCode = '';
        if (typeof title === 'object' && title !== null) {
            var options = title;
            title = options.title || '提示';
            message = options.message || '';
            buttons = options.buttons || ['确定'];
            callback = options.callback || options.onConfirm || null;
            mountRoot = options.mountRoot;
            errorCode = options.errorCode || '';
            if (options.dismissOnMask === false) {
                dismissOnMask = false;
            }
        }

        if (!buttons) buttons = ['确定'];

        var root = getAlertMountRoot(mountRoot);
        var onBody = root === document.body;
        var container = getOrCreateAlertContainer(root);
        container.innerHTML = '';

        var created = createAlertDialog(title, message, buttons, onBody, errorCode);
        var dialog = created.dialog;
        var buttonElements = created.buttons;
        container.appendChild(dialog);

        Array.from(buttonElements).forEach(function (buttonEl, index) {
            buttonEl.addEventListener('click', function () {
                hideAlert(container, function () {
                    if (callback) {
                        callback(buttons[index], index);
                    }
                });
            });
        });

        setTimeout(function () {
            container.style.opacity = '1';
            dialog.style.transform = 'scale(1)';
        }, 10);

        if (dismissOnMask) {
            container.addEventListener('click', function (e) {
                if (e.target === container) {
                    // 点遮罩 = 取消，不触发确认回调
                    hideAlert(container, null);
                }
            });
        }

        return container;
    };

    function hideAlert(container, callback) {
        if (!container || !container.parentNode) return;

        var dialog = container.querySelector('.web-alert-dialog');
        container.style.opacity = '0';
        if (dialog) {
            dialog.style.transform = 'scale(0.8)';
        }

        setTimeout(function () {
            if (container.parentNode) {
                container.parentNode.removeChild(container);
            }
            if (callback) callback();
        }, 300);
    }

    /** 关闭指定挂载点（或默认 toast-root / body）上的 alert */
    window.hideAlert = function (mountRoot) {
        var root = getAlertMountRoot(mountRoot);
        var container = root.querySelector('[' + ALERT_CONTAINER_ATTR + ']');
        if (container) {
            hideAlert(container, null);
        }
    };
})(typeof window !== 'undefined' ? window : this);
