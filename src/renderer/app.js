import { createStore } from './lib/store.js';
import { escapeHtml, uid, clamp } from './lib/dom.js';
import { defaultState } from './data/defaultState.js';
import { renderQuestsPanel } from './modules/quests.js';
import { renderTemplatesPanel } from './modules/templates.js';
import { renderMapPanel } from './modules/map.js';
import { renderImportsPanel, parseScheduleText } from './modules/imports.js';
import { renderSettingsPanel } from './modules/settings.js';
import { defaultAccentByTheme } from './modules/theme.js';

const store = createStore(defaultState());
const root = document.getElementById('app');
const windowKind = new URLSearchParams(window.location.search).get('window') || 'main';

const tabLabels = {
  quests: '任务界面',
  map: '地图界面',
  imports: '课表导入',
  templates: '任务模板',
  settings: '系统设置',
};

const statusLabels = {
  todo: '待办',
  'in-progress': '进行中',
  done: '完成',
  archived: '归档',
};

function getTrackedQuests(state) {
  return state.quests
    .filter((quest) => quest.tracked && quest.status !== 'archived')
    .slice(0, 5);
}

function renderTracker(state) {
  const tracked = getTrackedQuests(state);

  return `
    <aside class="tracker-panel" aria-label="当前跟踪任务">
      <div class="tracker-head">
        <div>
          <span class="eyebrow">Tracked</span>
          <h2>当前跟踪</h2>
        </div>
        <span class="tracker-count">${tracked.length}</span>
      </div>
      <div class="tracker-list">
        ${tracked
          .map(
            (quest) => `
              <article class="tracker-card" data-xp="${Number(quest.xp || 0)}">
                <div class="tracker-card-top">
                  <span class="tag">${escapeHtml(statusLabels[quest.status] ?? quest.status)}</span>
                  <span>${Number(quest.xp || 0)} XP</span>
                </div>
                <h3>${escapeHtml(quest.title)}</h3>
                <p>${escapeHtml(quest.location || quest.dueAt || '未设置地点')}</p>
                <div class="tracker-actions">
                  <button type="button" class="ghost-btn" data-action="open-quest-detail" data-quest-id="${quest.id}">详情</button>
                  <button type="button" class="ghost-btn" data-action="toggle-quest-status" data-quest-id="${quest.id}">推进</button>
                </div>
              </article>
            `,
          )
          .join('') || '<p class="empty">还没有跟踪任务。在任务界面勾选“跟踪”。</p>'}
      </div>
      <div class="hotkey-row">
        <span><kbd>J</kbd> 任务</span>
        <span><kbd>M</kbd> 地图</span>
      </div>
    </aside>
  `;
}

function buildMainShell(state, body) {
  const tracked = getTrackedQuests(state);

  return `
    <div class="shell shell-main theme-${state.settings.theme}" style="--accent:${state.settings.accent || defaultAccentByTheme[state.settings.theme]}">
      <header class="topbar">
        <div class="drag-zone">
          <div class="brand">
            <span class="badge">RPG</span>
            <div>
              <h1>校园任务栏</h1>
              <p>Quest Log / Campus Overlay</p>
            </div>
          </div>
        </div>
        <div class="top-actions">
          <button class="icon-btn" data-action="minimize-window" title="最小化">_</button>
          <button class="icon-btn" data-action="toggle-fullscreen" title="全屏/还原">MAX</button>
          <button class="icon-btn" data-action="toggle-pin" title="置顶">${state.settings.pinned ? 'TOP' : 'PIN'}</button>
          <button class="icon-btn" data-action="close-window" title="关闭">×</button>
        </div>
      </header>

      <section class="command-strip">
        <div>
          <span class="eyebrow">${escapeHtml(state.settings.theme === 'industrial' ? 'Endfield-inspired Quest OS' : 'Fantasy Adventurer Journal')}</span>
          <strong>${escapeHtml(tabLabels[state.ui.activeTab] ?? '任务界面')}</strong>
        </div>
        <div class="hero-metrics">
          <span>${state.quests.length} quests</span>
          <span>${tracked.length} tracked</span>
          <span>${state.map.markers.length} markers</span>
        </div>
      </section>

      <div class="workspace-layout">
        <nav class="tabs" aria-label="主导航">
          ${['quests', 'imports', 'templates', 'settings']
            .map(
              (tab) => `
                <button class="tab ${state.ui.activeTab === tab ? 'active' : ''}" data-action="set-tab" data-tab="${tab}">
                  <span>${escapeHtml(tabLabels[tab])}</span>
                  <small>${tab === 'quests' ? 'J' : ''}</small>
                </button>
              `,
            )
            .join('')}
          <button class="tab tab-launch" data-action="open-map-window">
            <span>${escapeHtml(tabLabels.map)}</span>
            <small>M</small>
          </button>
          <button class="tab tab-launch" data-action="show-tracker-window">
            <span>显示跟踪栏</span>
            <small>TOP</small>
          </button>
        </nav>

        <main class="content">
          ${body}
        </main>
      </div>
    </div>
  `;
}

function buildMapShell(state) {
  return `
    <div class="shell shell-map theme-${state.settings.theme}" style="--accent:${state.settings.accent || defaultAccentByTheme[state.settings.theme]}">
      <header class="topbar">
        <div class="drag-zone">
          <div class="brand">
            <span class="badge">MAP</span>
            <div>
              <h1>校园地图</h1>
              <p>Campus Map / Location Layer</p>
            </div>
          </div>
        </div>
        <div class="top-actions">
          <button class="icon-btn" data-action="open-main-window" title="任务界面">J</button>
          <button class="icon-btn" data-action="minimize-window" title="最小化">_</button>
          <button class="icon-btn" data-action="toggle-fullscreen" title="全屏/还原">MAX</button>
          <button class="icon-btn" data-action="close-window" title="关闭">×</button>
        </div>
      </header>
      <section class="command-strip">
        <div>
          <span class="eyebrow">Independent Map Window</span>
          <strong>地图界面</strong>
        </div>
        <div class="hero-metrics">
          <span>${state.map.markers.length} markers</span>
          <span>${state.map.pathPoints.length} paths</span>
          <span><kbd>J</kbd> tasks</span>
        </div>
      </section>
      <main class="content content-standalone">
        ${renderMapPanel(state)}
      </main>
    </div>
  `;
}

function buildTrackerShell(state) {
  return `
    <div class="tracker-shell theme-${state.settings.theme}" style="--accent:${state.settings.accent || defaultAccentByTheme[state.settings.theme]}">
      <header class="tracker-window-bar">
        <div class="drag-zone">
          <span class="eyebrow">Pinned Overlay</span>
          <strong>当前跟踪</strong>
        </div>
        <div class="top-actions">
          <button class="icon-btn" data-action="open-main-window" title="任务界面">J</button>
          <button class="icon-btn" data-action="close-window" title="关闭">×</button>
        </div>
      </header>
      ${renderTracker(state)}
    </div>
  `;
}

function render() {
  const state = store.getState();
  document.body.dataset.theme = state.settings.theme;
  document.body.dataset.density = state.settings.density;
  document.body.dataset.window = windowKind;

  if (windowKind === 'tracker') {
    root.innerHTML = buildTrackerShell(state);
    return;
  }

  if (windowKind === 'map') {
    root.innerHTML = buildMapShell(state);
    return;
  }

  const mainTab = state.ui.activeTab === 'map' ? 'quests' : state.ui.activeTab;
  const mainState = { ...state, ui: { ...state.ui, activeTab: mainTab } };
  root.innerHTML = buildMainShell(
    mainState,
    {
      quests: renderQuestsPanel(state),
      imports: renderImportsPanel(state),
      templates: renderTemplatesPanel(state),
      settings: renderSettingsPanel(state),
    }[mainTab] ?? renderQuestsPanel(state),
  );
}

function updateState(recipe) {
  store.update(recipe);
  render();
}

function readForm(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function applyQuestForm(formData, state) {
  const existing = state.quests.find((item) => item.id === formData.id);
  const canSetTracked = Boolean(formData.id) || Object.prototype.hasOwnProperty.call(formData, 'tracked');
  const quest = {
    id: formData.id || uid('quest'),
    title: formData.title.trim() || '未命名任务',
    category: formData.category,
    status: existing?.status ?? 'todo',
    priority: formData.priority || 'medium',
    xp: Number(formData.xp || 0),
    dueAt: formData.dueAt || '',
    location: formData.location || '',
    note: formData.note || '',
    templateId: formData.templateId || '',
    tracked: canSetTracked ? formData.tracked === 'on' : Boolean(existing?.tracked),
  };

  const index = state.quests.findIndex((item) => item.id === quest.id);
  if (index >= 0) {
    state.quests[index] = quest;
  } else {
    state.quests.unshift(quest);
  }

  state.ui.editingQuestId = null;
}

function applyTemplateForm(formData, state) {
  const template = {
    id: formData.id || uid('tpl'),
    name: formData.name.trim() || '未命名模板',
    category: formData.category,
    priority: formData.priority || 'medium',
    xp: Number(formData.xp || 0),
    titlePattern: formData.titlePattern || '{name}',
    note: formData.note || '',
  };

  const index = state.templates.findIndex((item) => item.id === template.id);
  if (index >= 0) {
    state.templates[index] = template;
  } else {
    state.templates.unshift(template);
  }

  state.ui.editingTemplateId = null;
}

function addQuestFromTemplate(templateId, state) {
  const template = state.templates.find((item) => item.id === templateId);
  if (!template) {
    return;
  }

  const title = template.titlePattern.replace('{name}', template.name);
  state.quests.unshift({
    id: uid('quest'),
    title,
    category: template.category,
    status: 'todo',
    priority: template.priority,
    xp: template.xp,
    dueAt: '',
    location: '',
    note: template.note,
    templateId: template.id,
    tracked: false,
  });
}

function updateMapItem(formData, state) {
  const kind = formData.kind === 'path' ? 'pathPoints' : 'markers';
  const existing = state.map[kind].find((entry) => entry.id === formData.id) ?? null;
  const item = {
    id: formData.id || uid(kind === 'markers' ? 'marker' : 'path'),
    name: formData.name.trim() || (kind === 'markers' ? '新标记' : '新路径点'),
    x: clamp(Number(formData.x || 0), 0, 100),
    y: clamp(Number(formData.y || 0), 0, 100),
    note: formData.note || '',
    linkedQuestId: formData.linkedQuestId || null,
  };

  const list = state.map[kind];
  const index = list.findIndex((entry) => entry.id === item.id);
  if (index >= 0) {
    list[index] = item;
  } else {
    list.push(item);
  }

  if (item.linkedQuestId && kind === 'markers') {
    const quest = state.quests.find((entry) => entry.id === item.linkedQuestId);
    if (quest) {
      quest.location = item.name;
    }
  }

  state.ui.editingMapItem = null;
}

async function handleMapImageInput(input, state) {
  const [file] = input.files ?? [];
  if (!file) {
    return;
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  updateState((draft) => {
    draft.map.imageDataUrl = dataUrl;
    draft.map.title = draft.map.title || file.name.replace(/\.[^.]+$/, '');
  });
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const state = store.getState();

  if (action === 'set-tab') {
    updateState((draft) => {
      draft.ui.activeTab = button.dataset.tab;
    });
  }

  if (action === 'close-window') {
    window.rpgCampus?.window?.close();
  }

  if (action === 'minimize-window') {
    window.rpgCampus?.window?.minimize();
  }

  if (action === 'toggle-fullscreen') {
    window.rpgCampus?.window?.toggleFullscreen();
  }

  if (action === 'toggle-pin') {
    updateState((draft) => {
      draft.settings.pinned = !draft.settings.pinned;
    });
    const next = !state.settings.pinned;
    window.rpgCampus?.window?.togglePin(next);
  }

  if (action === 'open-main-window') {
    window.rpgCampus?.window?.openMain({ tab: 'quests' });
  }

  if (action === 'open-map-window') {
    window.rpgCampus?.window?.openMap();
  }

  if (action === 'show-tracker-window') {
    window.rpgCampus?.window?.showTracker();
  }

  if (action === 'set-density') {
    updateState((draft) => {
      draft.settings.density = button.dataset.density;
    });
  }

  if (action === 'set-theme') {
    updateState((draft) => {
      draft.settings.theme = button.dataset.theme;
      draft.settings.accent = defaultAccentByTheme[button.dataset.theme] ?? draft.settings.accent;
    });
  }

  if (action === 'set-accent') {
    updateState((draft) => {
      draft.settings.accent = button.dataset.accent;
    });
  }

  if (action === 'edit-quest') {
    updateState((draft) => {
      draft.ui.editingQuestId = button.dataset.questId;
      draft.ui.activeTab = 'quests';
    });
  }

  if (action === 'open-quest-detail') {
    updateState((draft) => {
      draft.ui.editingQuestId = button.dataset.questId;
      draft.ui.activeTab = 'quests';
    });
    window.rpgCampus?.window?.openMain({ tab: 'quests', questId: button.dataset.questId });
  }

  if (action === 'cancel-quest-edit') {
    updateState((draft) => {
      draft.ui.editingQuestId = null;
    });
  }

  if (action === 'toggle-quest-tracked') {
    updateState((draft) => {
      const quest = draft.quests.find((item) => item.id === button.dataset.questId);
      if (quest) {
        quest.tracked = !quest.tracked;
      }
    });
  }

  if (action === 'toggle-quest-status') {
    updateState((draft) => {
      const quest = draft.quests.find((item) => item.id === button.dataset.questId);
      if (!quest) return;
      const order = ['todo', 'in-progress', 'done', 'archived'];
      const index = order.indexOf(quest.status);
      quest.status = order[(index + 1) % order.length];
    });
  }

  if (action === 'delete-quest') {
    updateState((draft) => {
      draft.quests = draft.quests.filter((item) => item.id !== button.dataset.questId);
    });
  }

  if (action === 'use-template') {
    updateState((draft) => {
      addQuestFromTemplate(button.dataset.templateId, draft);
    });
  }

  if (action === 'edit-template') {
    updateState((draft) => {
      draft.ui.editingTemplateId = button.dataset.templateId;
      draft.ui.activeTab = 'templates';
    });
  }

  if (action === 'cancel-template-edit') {
    updateState((draft) => {
      draft.ui.editingTemplateId = null;
    });
  }

  if (action === 'delete-template') {
    updateState((draft) => {
      draft.templates = draft.templates.filter((item) => item.id !== button.dataset.templateId);
    });
  }

  if (action === 'set-map-mode') {
    updateState((draft) => {
      draft.ui.mapDraftMode = button.dataset.mode;
    });
  }

  if (action === 'clear-map-image') {
    updateState((draft) => {
      draft.map.imageDataUrl = '';
    });
  }

  if (action === 'edit-map-item') {
    updateState((draft) => {
      const kind = button.dataset.mapKind === 'path' ? 'pathPoints' : 'markers';
      const item = draft.map[kind].find((entry) => entry.id === button.dataset.mapId);
      if (item) {
        draft.ui.editingMapItem = { ...item, kind: button.dataset.mapKind };
      }
      draft.ui.activeTab = 'map';
    });
  }

  if (action === 'delete-map-item') {
    updateState((draft) => {
      const kind = button.dataset.mapKind === 'path' ? 'pathPoints' : 'markers';
      draft.map[kind] = draft.map[kind].filter((item) => item.id !== button.dataset.mapId);
    });
  }

  if (action === 'cancel-map-edit') {
    updateState((draft) => {
      draft.ui.editingMapItem = null;
    });
  }

  if (action === 'scan-map-ocr') {
    updateState((draft) => {
      draft.ui.mapOcrText = draft.ui.mapOcrText || '北门\n图书馆\n实验楼\n食堂';
    });
  }

  if (action === 'ingest-map-ocr') {
    updateState((draft) => {
      const lines = (draft.ui.mapOcrText || '')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      lines.slice(0, 6).forEach((line, index) => {
        draft.map.markers.push({
          id: uid('marker'),
          name: line,
          x: 20 + index * 10,
          y: 30 + index * 8,
          linkedQuestId: null,
          note: '由 OCR 候选生成',
        });
      });
    });
  }

  if (action === 'preview-schedule-text') {
    const text = store.getState().imports.draftText || '';
    updateState((draft) => {
      draft.imports.lastFileName = '粘贴文本';
      draft.imports.lastPreview = parseScheduleText(text, 'schedule.txt');
      draft.ui.activeTab = 'imports';
    });
  }

  if (action === 'commit-import-preview') {
    updateState((draft) => {
      const preview = draft.imports.lastPreview ?? [];
      preview.forEach((quest) => {
        quest.tracked = false;
      });
      draft.quests.unshift(...preview);
      draft.imports.lastImportedCount = preview.length;
      draft.imports.lastPreview = [];
      draft.ui.activeTab = 'quests';
    });
  }

  if (action === 'map-stage') {
    const stage = button;
    const stateAfter = store.getState();
    if (!stateAfter.map.imageDataUrl) {
      return;
    }

    const kind = stateAfter.ui.mapDraftMode === 'path' ? 'pathPoints' : 'markers';
    const rect = stage.getBoundingClientRect();
    const x = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
    const y = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);

    updateState((draft) => {
      draft.map[kind].push({
        id: uid(kind === 'markers' ? 'marker' : 'path'),
        name: kind === 'markers' ? '新标记' : '新路径点',
        x,
        y,
        note: '点击地图创建',
        linkedQuestId: null,
      });
    });
  }
});

document.addEventListener('keydown', (event) => {
  const target = event.target;
  const isEditingText = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
  if (isEditingText || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }

  const key = event.key.toLowerCase();
  if (key === 'j') {
    updateState((draft) => {
      draft.ui.activeTab = 'quests';
    });
    window.rpgCampus?.window?.openMain({ tab: 'quests' });
  }

  if (key === 'm') {
    window.rpgCampus?.window?.openMap();
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  event.preventDefault();
  const formData = readForm(form);

  if (form.dataset.form === 'quick-quest-form' || form.dataset.form === 'quest-form') {
    updateState((draft) => {
      applyQuestForm(formData, draft);
      draft.ui.activeTab = 'quests';
    });
    form.reset();
  }

  if (form.dataset.form === 'template-form') {
    updateState((draft) => {
      applyTemplateForm(formData, draft);
      draft.ui.activeTab = 'templates';
    });
    form.reset();
  }

  if (form.dataset.form === 'map-item-form') {
    updateState((draft) => {
      updateMapItem(formData, draft);
      draft.ui.activeTab = 'map';
    });
    form.reset();
  }
});

document.addEventListener('change', async (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement || input instanceof HTMLSelectElement)) {
    return;
  }

  if (input.dataset.action === 'import-map-image') {
    const state = store.getState();
    await handleMapImageInput(input, state);
    input.value = '';
  }

  if (input.dataset.action === 'import-schedule-file') {
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();
    const imported = parseScheduleText(text, file.name);

    updateState((draft) => {
      draft.imports.lastFileName = file.name;
      draft.imports.lastPreview = imported;
      draft.ui.activeTab = 'imports';
    });

    input.value = '';
  }
});

document.addEventListener('input', (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) {
    return;
  }

  if (input.name === 'mapTitle') {
    store.setState((draft) => {
      draft.map.title = input.value;
      return draft;
    });
  }

  if (input.name === 'ocrText') {
    store.setState((draft) => {
      draft.ui.mapOcrText = input.value;
      return draft;
    });
  }

  if (input.name === 'scheduleText') {
    store.setState((draft) => {
      draft.imports.draftText = input.value;
      return draft;
    });
  }
});

store.load().then(() => {
  window.rpgCampus?.storage?.onChanged?.((nextState) => {
    store.replace(nextState);
    render();
  });
  render();
});
