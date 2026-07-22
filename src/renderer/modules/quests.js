import { escapeHtml, groupBy } from '../lib/dom.js';

const categoryLabels = {
  main: '主线',
  side: '支线',
  daily: '每日',
  event: '事件',
};

const statusLabels = {
  todo: '待办',
  'in-progress': '进行中',
  done: '完成',
  archived: '归档',
};

function renderQuestCard(task) {
  return `
    <article class="quest-card ${task.status} ${task.tracked ? 'tracked' : ''}" data-quest-id="${task.id}" data-xp="${Number(task.xp || 0)}">
      <div class="quest-meta">
        <span class="tag">${escapeHtml(categoryLabels[task.category] ?? task.category)}</span>
        <span class="tag dim">${task.tracked ? '跟踪中' : escapeHtml(task.priority)}</span>
      </div>
      <h3>${escapeHtml(task.title)}</h3>
      <p>${escapeHtml(task.location || task.note || '未设置地点')}</p>
      <div class="quest-stats">
        <span>${escapeHtml(statusLabels[task.status] ?? task.status)}</span>
        <span>${task.xp ?? 0} XP</span>
        <span>${escapeHtml(task.dueAt || '无截止时间')}</span>
      </div>
      <div class="action-row">
        <button class="ghost-btn" data-action="edit-quest" data-quest-id="${task.id}">编辑</button>
        <button class="ghost-btn" data-action="toggle-quest-tracked" data-quest-id="${task.id}">${task.tracked ? '取消跟踪' : '跟踪'}</button>
        <button class="ghost-btn" data-action="toggle-quest-status" data-quest-id="${task.id}">切换状态</button>
        <button class="ghost-btn danger" data-action="delete-quest" data-quest-id="${task.id}">删除</button>
      </div>
    </article>
  `;
}

function renderGroup(title, items) {
  return `
    <section class="group-block">
      <div class="group-heading">
        <h3>${escapeHtml(title)}</h3>
        <span>${items.length}</span>
      </div>
      <div class="quest-list">${items.map(renderQuestCard).join('') || '<p class="empty">暂无任务</p>'}</div>
    </section>
  `;
}

export function renderQuestsPanel(state) {
  const grouped = groupBy(state.quests, (item) => item.category);
  const editing = state.quests.find((item) => item.id === state.ui.editingQuestId) ?? null;
  const totalXp = state.quests.reduce((sum, quest) => sum + (Number(quest.xp) || 0), 0);
  const locations = [...new Set(state.map.markers.map((marker) => marker.name).filter(Boolean))];

  return `
    <section class="panel-block">
      <div class="panel-heading">
        <h2>任务编队</h2>
        <span>${state.quests.filter((quest) => quest.tracked).length} 跟踪 / ${state.quests.length} 项 / ${totalXp} XP</span>
      </div>

      <form class="editor-form" data-form="quest-form">
        <input type="hidden" name="id" value="${editing?.id ?? ''}" />
        <label>
          <span>任务标题</span>
          <input name="title" value="${escapeHtml(editing?.title ?? '')}" placeholder="例如：提交实验报告" />
        </label>
        <div class="two-col">
          <label>
            <span>任务等级</span>
            <select name="category">
              ${['main', 'side', 'daily', 'event']
                .map(
                  (type) => `
                    <option value="${type}" ${editing?.category === type ? 'selected' : ''}>${categoryLabels[type]}</option>
                  `,
                )
                .join('')}
            </select>
          </label>
          <label>
            <span>优先级</span>
            <select name="priority">
              ${['low', 'medium', 'high']
                .map(
                  (level) => `
                    <option value="${level}" ${editing?.priority === level ? 'selected' : ''}>${level}</option>
                  `,
                )
                .join('')}
            </select>
          </label>
        </div>
        <div class="two-col">
          <label>
            <span>地点</span>
            <input name="location" list="campus-location-options" value="${escapeHtml(editing?.location ?? '')}" placeholder="例如：教学楼 A" />
            <datalist id="campus-location-options">
              ${locations.map((name) => `<option value="${escapeHtml(name)}"></option>`).join('')}
            </datalist>
          </label>
          <label>
            <span>奖励 XP</span>
            <input name="xp" type="number" min="0" value="${editing?.xp ?? 0}" />
          </label>
        </div>
        <div class="two-col">
          <label>
            <span>截止时间</span>
            <input name="dueAt" value="${escapeHtml(editing?.dueAt ?? '')}" placeholder="例如：今晚 20:00" />
          </label>
          <label>
            <span>来源模板</span>
            <input name="templateId" value="${escapeHtml(editing?.templateId ?? '')}" placeholder="可留空" />
          </label>
        </div>
        <label>
          <span>备注</span>
          <textarea name="note" rows="2" placeholder="补充说明">${escapeHtml(editing?.note ?? '')}</textarea>
        </label>
        <label class="checkline">
          <input type="checkbox" name="tracked" ${editing?.tracked ? 'checked' : ''} />
          <span>加入右上角悬浮跟踪栏</span>
        </label>
        <div class="action-row">
          <button type="submit" class="primary-btn">${editing ? '保存任务' : '新增任务'}</button>
          ${editing ? '<button type="button" class="ghost-btn" data-action="cancel-quest-edit">取消编辑</button>' : ''}
        </div>
      </form>
    </section>

    <section class="panel-block">
      <div class="group-grid">
        ${renderGroup('主线', grouped.main ?? [])}
        ${renderGroup('支线', grouped.side ?? [])}
        ${renderGroup('每日', grouped.daily ?? [])}
        ${renderGroup('事件', grouped.event ?? [])}
      </div>
    </section>
  `;
}
