import { escapeHtml } from '../lib/dom.js';
import { accentOptions, themeOptions } from './theme.js';

export function renderSettingsPanel(state) {
  const themeButtons = themeOptions
    .map(
      (option) => `
        <button class="chip ${state.settings.theme === option.id ? 'active' : ''}" data-action="set-theme" data-theme="${option.id}">
          ${escapeHtml(option.label)}
        </button>
      `,
    )
    .join('');

  const accentButtons = accentOptions
    .map(
      (color) => `
        <button
          class="swatch ${state.settings.accent === color ? 'active' : ''}"
          data-action="set-accent"
          data-accent="${color}"
          style="--swatch:${color}"
          aria-label="${color}"
        ></button>
      `,
    )
    .join('');
  const densityButtons = ['compact', 'comfortable']
    .map(
      (density) => `
        <button class="chip ${state.settings.density === density ? 'active' : ''}" data-action="set-density" data-density="${density}">
          ${density === 'compact' ? '紧凑' : '舒展'}
        </button>
      `,
    )
    .join('');

  return `
    <section class="panel-block">
      <div class="panel-heading">
        <h2>样式与窗口</h2>
        <span>轻量化设置</span>
      </div>
      <div class="stack">
        <div class="chip-row">${themeButtons}</div>
        <div class="chip-row">${densityButtons}</div>
        <div class="swatch-row">${accentButtons}</div>
        <label class="checkline">
          <input type="checkbox" data-action="toggle-pin" ${state.settings.pinned ? 'checked' : ''} />
          <span>置顶显示在右上角</span>
        </label>
        <div class="action-row">
          <button type="button" class="ghost-btn" data-action="show-tracker-window">显示跟踪栏</button>
          <button type="button" class="ghost-btn" data-action="open-map-window">打开地图窗口</button>
        </div>
        <div class="hint">
          当前主题：<strong>${escapeHtml(state.settings.theme === 'industrial' ? '终末地式工业风' : '原神式幻想 RPG')}</strong>
        </div>
      </div>
    </section>
  `;
}
