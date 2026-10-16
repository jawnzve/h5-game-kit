import '@/styles/tokens.css';
import '@/styles/actions.css';
import '@/styles/app-scroll-lock.css';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from '@/App.vue';
import { setupE2EHooks } from '@/lib/e2e';
import { initAppLifecycle } from '@/lib/app-lifecycle';
import { installPageScrollLock } from '@/lib/page-scroll-lock';
import { installKickOutsideClose } from '@/lib/kick-player';

const gameId = import.meta.env.VITE_GAME_ID;

installPageScrollLock();
installKickOutsideClose();
setupE2EHooks(gameId);
initAppLifecycle();

createApp(App).use(createPinia()).mount('#app');
