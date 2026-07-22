import { escapeHtml } from '../lib/dom.js';

function renderTemplateCard(template) {
  return `
    <article class="template-card" data-template-id="${template.id}">
      <div class="template-top">
        <span class="tag">${escapeHtml(template.category)}</span>
        <span class="xp">${escapeHtml(template.priority ?? 'medium')} / ${template.xp} XP</span>
      </div>
      <h3>${escapeHtml(template.name)}</h3>
      <p>${escapeHtml(template.titlePattern)}</p>
      <small>${escapeHtml(template.note)}</small>
      <div class="action-row">
        <button class="ghost-btn" data-action="use-template" data-template-id="${template.id}">生成任务</button>
        <button class="ghost-btn" data-action="edit-template" data-template-id="${template.id}">编辑</button>
        <button class="ghost-btn danger" data-action="delete-template" data-template-id="${template.id}">删除</button>
      </div>
    </article>
  `;
}

export function renderTemplatesPanel(state) {
  const editing = state.templates.find((item) => item.id === state.ui.editingTemplateId) ?? null;
  const cards = state.templates.map(renderTemplateCard).join('');

  return `
    <section class="panel-block">
      <div class="panel-heading">
        <h2>任务模板</h2>
        <span>${state.templates.length} 套模板</span>
      </div>

      <form class="editor-form" data-form="template-form">
        <input type="hidden" name="id" value="${editing?.id ?? ''}" />
        <label>
          <span>模板名称</span>
          <input name="name" value="${escapeHtml(editing?.name ?? '')}" placeholder="例如：晚自习副本" />
        </label>
        <label>
          <span>标题模板</span>
          <input name="titlePattern" value="${escapeHtml(editing?.titlePattern ?? '')}" placeholder="例如：任务：{name}" />
        </label>
        <div class="two-col">
          <label>
            <span>类型</span>
            <select name="category">
              ${['main', 'side', 'daily', 'event']
                .map(
                  (type) => `
                    <option value="${type}" ${editing?.category === type ? 'selected' : ''}>${type}</option>
                  `,
                )
                .join('')}
            </select>
          </label>
          <label>
            <span>默认优先级</span>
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
            <span>奖励 XP</span>
            <input name="xp" type="number" min="0" value="${editing?.xp ?? 0}" />
          </label>
        </div>
        <label>
          <span>模板说明</span>
          <textarea name="note" rows="2" placeholder="模板用途说明">${escapeHtml(editing?.note ?? '')}</textarea>
        </label>
        <div class="action-row">
          <button type="submit" class="primary-btn">${editing ? '保存模板' : '新增模板'}</button>
          ${editing ? '<button type="button" class="ghost-btn" data-action="cancel-template-edit">取消编辑</button>' : ''}
        </div>
      </form>

      <div class="card-grid">${cards}</div>
    </section>
  `;
}
