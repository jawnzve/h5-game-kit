import '@/styles/tokens.css';
import '@/styles/actions.css';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PreviewApp from '@/PreviewApp.vue';
import { applyDeviceInsets, DEFAULT_DEVICE_INSETS } from '@/lib/device-insets';

applyDeviceInsets(DEFAULT_DEVICE_INSETS);

createApp(PreviewApp).use(createPinia()).mount('#app');
