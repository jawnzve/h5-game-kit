<script setup lang="ts">
import { computed } from 'vue';
import {
  bgmEnabled,
  bgmVolumePercent,
  isBgmRegistered,
  isSfxRegistered,
  setBgmEnabled,
  setBgmVolumePercent,
  setSfxEnabled,
  setSfxVolumePercent,
  sfxEnabled,
  sfxVolumePercent,
} from '@/lib/audio-settings';

const props = defineProps<{
  /** 各游戏自己的意见反馈地址。 */
  feedbackUrl: string;
}>();

const showBgm = computed(() => isBgmRegistered());
const showSfx = computed(() => isSfxRegistered());

function onBgmVolume(event: Event) {
  const value = Number((event.target as HTMLInputElement).value);
  setBgmVolumePercent(value);
}

function onSfxVolume(event: Event) {
  const value = Number((event.target as HTMLInputElement).value);
  setSfxVolumePercent(value);
}

function onBgmToggle(event: Event) {
  setBgmEnabled((event.target as HTMLInputElement).checked);
}

function onSfxToggle(event: Event) {
  setSfxEnabled((event.target as HTMLInputElement).checked);
}

function openFeedback() {
  const url = props.feedbackUrl.trim();
  if (!url) return;
  window.location.href = url;
}
</script>

<template>
  <div class="kit-settings-fields" data-testid="el-audio-settings-fields">
    <div
      v-if="showBgm"
      class="kit-settings-row"
      :class="{ 'is-disabled': !bgmEnabled }"
    >
      <span class="kit-settings-label">音乐</span>
      <input
        class="kit-settings-slider"
        type="range"
        min="0"
        max="100"
        step="1"
        data-testid="el-audio-settings-bgm-volume"
        :style="{ '--kit-slider-pct': `${bgmVolumePercent}%` }"
        :value="bgmVolumePercent"
        :disabled="!bgmEnabled"
        aria-label="音乐音量"
        @input="onBgmVolume"
      />
      <span class="kit-settings-percent" data-testid="el-audio-settings-bgm-percent">{{ bgmVolumePercent }}</span>
      <label class="kit-settings-switch">
        <input
          type="checkbox"
          data-testid="el-audio-settings-bgm-toggle"
          :checked="bgmEnabled"
          @change="onBgmToggle"
        />
        <span class="kit-settings-switch-ui" aria-hidden="true" />
      </label>
    </div>

    <div
      v-if="showSfx"
      class="kit-settings-row"
      :class="{ 'is-disabled': !sfxEnabled }"
    >
      <span class="kit-settings-label">音效</span>
      <input
        class="kit-settings-slider"
        type="range"
        min="0"
        max="100"
        step="1"
        data-testid="el-audio-settings-sfx-volume"
        :style="{ '--kit-slider-pct': `${sfxVolumePercent}%` }"
        :value="sfxVolumePercent"
        :disabled="!sfxEnabled"
        aria-label="音效音量"
        @input="onSfxVolume"
      />
      <span class="kit-settings-percent" data-testid="el-audio-settings-sfx-percent">{{ sfxVolumePercent }}</span>
      <label class="kit-settings-switch">
        <input
          type="checkbox"
          data-testid="el-audio-settings-sfx-toggle"
          :checked="sfxEnabled"
          @change="onSfxToggle"
        />
        <span class="kit-settings-switch-ui" aria-hidden="true" />
      </label>
    </div>

    <button
      type="button"
      class="kit-settings-feedback"
      data-testid="el-audio-settings-feedback"
      @click="openFeedback"
    >
      <span>意见反馈</span>
      <span class="kit-settings-feedback-arrow" aria-hidden="true">›</span>
    </button>
  </div>
</template>

<style scoped>
.kit-settings-row {
  display: flex;
  align-items: center;
  margin: 0 0 14px;
}
.kit-settings-row > *:not(:last-child) {
  margin-right: 8px;
}
.kit-settings-label {
  flex-shrink: 0;
  font-size: 14px;
  font-weight: bold;
}
.kit-settings-slider {
  --kit-slider-on: rgb(29, 199, 66);
  --kit-slider-off: var(--kit-text-muted);
  flex: 1 1 0;
  min-width: 0;
  height: 28px;
  margin: 0;
  background: transparent;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.kit-settings-slider:disabled {
  --kit-slider-on: #5c5c5c;
  cursor: not-allowed;
}
.kit-settings-slider::-webkit-slider-runnable-track {
  height: 6px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--kit-slider-on) 0%,
    var(--kit-slider-on) var(--kit-slider-pct, 50%),
    var(--kit-slider-off) var(--kit-slider-pct, 50%),
    var(--kit-slider-off) 100%
  );
}
.kit-settings-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  margin-top: -6px;
  border: 0;
  border-radius: 50%;
  background: var(--kit-slider-on);
}
.kit-settings-slider::-moz-range-track {
  height: 6px;
  border-radius: 999px;
  background: var(--kit-slider-off);
}
.kit-settings-slider::-moz-range-progress {
  height: 6px;
  border-radius: 999px;
  background: var(--kit-slider-on);
}
.kit-settings-slider::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 50%;
  background: var(--kit-slider-on);
}
.kit-settings-percent {
  flex-shrink: 0;
  min-width: 2em;
  font-size: 12px;
  font-weight: normal;
}
.kit-settings-row.is-disabled .kit-settings-percent {
  color: #5c5c5c;
}
.kit-settings-switch {
  position: relative;
  display: inline-block;
  flex-shrink: 0;
  width: 44px;
  height: 24px;
}
.kit-settings-switch input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}
.kit-settings-switch-ui {
  display: block;
  width: 44px;
  height: 24px;
  border-radius: 999px;
  background: var(--kit-text-muted);
}
.kit-settings-switch-ui::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
}
.kit-settings-switch input:checked + .kit-settings-switch-ui {
  background: rgb(29, 199, 66);
}
.kit-settings-switch input:checked + .kit-settings-switch-ui::after {
  transform: translateX(20px);
}
.kit-settings-feedback {
  display: block;
  width: 100%;
  margin: 4px 0 0;
  padding: 12px 0 2px;
  border: 0;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: inherit;
  font-size: 14px;
  font-weight: bold;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
}
.kit-settings-feedback-arrow {
  float: right;
  font-size: 22px;
  font-weight: normal;
  line-height: 1;
  opacity: 0.55;
}
</style>
