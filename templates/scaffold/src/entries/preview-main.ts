import '@/styles/tokens.css';
import '@/styles/actions.css';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PreviewApp from '@/PreviewApp.vue';
import { markBridgeCapabilityUnavailable } from '@/lib/bridge-capability';
import { applyDeviceInsets, DEFAULT_DEVICE_INSETS } from '@/lib/device-insets';

applyDeviceInsets(DEFAULT_DEVICE_INSETS);
/* Preview 无真桥：各桥默认关，走 H5；侧栏可逐项打开 */
markBridgeCapabilityUnavailable();

createApp(PreviewApp).use(createPinia()).mount('#app');
