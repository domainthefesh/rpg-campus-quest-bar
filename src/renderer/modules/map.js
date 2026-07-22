import { escapeHtml, clamp } from '../lib/dom.js';

function getLinkedQuestTitle(state, questId) {
  return state.quests.find((quest) => quest.id === questId)?.title ?? '';
}

function renderMarkerItem(item, kind, state) {
  const linkedQuestTitle = getLinkedQuestTitle(state, item.linkedQuestId);

  return `
    <li class="map-item" data-map-kind="${kind}" data-map-id="${item.id}">
      <button type="button" class="map-item-main" data-action="edit-map-item" data-map-kind="${kind}" data-map-id="${item.id}">
        <span>
          <strong>${escapeHtml(item.name)}</strong>
          ${linkedQuestTitle ? `<small>关联：${escapeHtml(linkedQuestTitle)}</small>` : ''}
        </span>
        <span>${Math.round(item.x)}% / ${Math.round(item.y)}%</span>
      </button>
      <button type="button" class="ghost-btn danger" data-action="delete-map-item" data-map-kind="${kind}" data-map-id="${item.id}">删除</button>
    </li>
  `;
}

export function renderMapPanel(state) {
  const map = state.map;
  const hasImage = Boolean(map.imageDataUrl);
  const editing = state.ui.editingMapItem ?? null;

  return `
    <section class="panel-block">
      <div class="panel-heading">
        <h2>校园地图</h2>
        <span>${map.markers.length} 标记 / ${map.pathPoints.length} 路径点</span>
      </div>

      <div class="editor-form">
        <label>
          <span>地图名称</span>
          <input name="mapTitle" value="${escapeHtml(map.title ?? '')}" data-action="sync-map-title" placeholder="例如：主校区地图" />
        </label>
        <div class="action-row">
          <label class="file-btn">
            <input type="file" accept="image/*" data-action="import-map-image" />
            <span>上传地图</span>
          </label>
          <button type="button" class="ghost-btn" data-action="clear-map-image">清除地图</button>
        </div>
      </div>

      <div class="map-toolbar">
        <button class="chip ${state.ui.mapDraftMode === 'marker' ? 'active' : ''}" data-action="set-map-mode" data-mode="marker">标记点</button>
        <button class="chip ${state.ui.mapDraftMode === 'path' ? 'active' : ''}" data-action="set-map-mode" data-mode="path">路径点</button>
        <button class="chip" data-action="scan-map-ocr">OCR 候选</button>
      </div>

      <form class="editor-form" data-form="map-item-form">
        <input type="hidden" name="id" value="${editing?.id ?? ''}" />
        <input type="hidden" name="kind" value="${editing?.kind ?? state.ui.mapDraftMode}" />
        <label>
          <span>${state.ui.mapDraftMode === 'path' ? '路径点名称' : '标记名称'}</span>
          <input name="name" value="${escapeHtml(editing?.name ?? '')}" placeholder="${state.ui.mapDraftMode === 'path' ? '例如：从北门到实验楼' : '例如：食堂一楼'}" />
        </label>
        <div class="two-col">
          <label>
            <span>X 坐标</span>
            <input name="x" type="number" min="0" max="100" value="${editing?.x ?? 0}" />
          </label>
          <label>
            <span>Y 坐标</span>
            <input name="y" type="number" min="0" max="100" value="${editing?.y ?? 0}" />
          </label>
        </div>
        <label>
          <span>备注</span>
          <textarea name="note" rows="2">${escapeHtml(editing?.note ?? '')}</textarea>
        </label>
        <label>
          <span>关联任务</span>
          <select name="linkedQuestId">
            <option value="">不关联</option>
            ${state.quests
              .map(
                (quest) => `
                  <option value="${quest.id}" ${editing?.linkedQuestId === quest.id ? 'selected' : ''}>${escapeHtml(quest.title)}</option>
                `,
              )
              .join('')}
          </select>
        </label>
        <div class="action-row">
          <button type="submit" class="primary-btn">${editing ? '保存点位' : '新增点位'}</button>
          ${editing ? '<button type="button" class="ghost-btn" data-action="cancel-map-edit">取消编辑</button>' : ''}
        </div>
      </form>

      <div class="map-stage ${hasImage ? 'has-image' : ''}" data-action="map-stage">
        ${hasImage
          ? `<img src="${map.imageDataUrl}" alt="${escapeHtml(map.title)}" />`
          : '<div class="map-empty">上传校园地图后，可直接点击地图区域布点。</div>'}
        ${map.markers
          .map(
            (item) => `
              <button
                class="map-pin marker"
                style="left:${clamp(item.x, 0, 100)}%;top:${clamp(item.y, 0, 100)}%;"
                data-action="edit-map-item"
                data-map-kind="marker"
                data-map-id="${item.id}"
                title="${escapeHtml(item.name)}"
              ></button>
            `,
          )
          .join('')}
        ${map.pathPoints
          .map(
            (item) => `
              <button
                class="map-pin path"
                style="left:${clamp(item.x, 0, 100)}%;top:${clamp(item.y, 0, 100)}%;"
                data-action="edit-map-item"
                data-map-kind="path"
                data-map-id="${item.id}"
                title="${escapeHtml(item.name)}"
              ></button>
            `,
          )
          .join('')}
      </div>

      <label class="ocr-box">
        <span>OCR 识别结果接入位</span>
        <textarea rows="3" name="ocrText" data-action="sync-map-ocr" placeholder="把识别出来的文字贴在这里，后续可接入正式 OCR 引擎">${escapeHtml(state.ui.mapOcrText ?? '')}</textarea>
      </label>
      <div class="action-row">
        <button type="button" class="ghost-btn" data-action="ingest-map-ocr">生成候选标记</button>
      </div>
    </section>

    <section class="panel-block">
      <div class="group-grid single">
        <section class="group-block">
          <div class="group-heading">
            <h3>地图标记</h3>
            <span>${map.markers.length}</span>
          </div>
          <ul class="map-list">
            ${map.markers.map((item) => renderMarkerItem(item, 'marker', state)).join('') || '<li class="empty">暂无标记</li>'}
          </ul>
        </section>
        <section class="group-block">
          <div class="group-heading">
            <h3>路径点</h3>
            <span>${map.pathPoints.length}</span>
          </div>
          <ul class="map-list">
            ${map.pathPoints.map((item) => renderMarkerItem(item, 'path', state)).join('') || '<li class="empty">暂无路径点</li>'}
          </ul>
        </section>
      </div>
    </section>
  `;
}
