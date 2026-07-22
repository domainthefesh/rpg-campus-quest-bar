import { escapeHtml } from '../lib/dom.js';
import { rowsToObjects } from '../lib/csv.js';
import { uid } from '../lib/dom.js';

function normalizeCategory(value = '') {
  const text = value.toLowerCase();
  if (text.includes('main') || text.includes('主')) return 'main';
  if (text.includes('daily') || text.includes('日')) return 'daily';
  if (text.includes('event') || text.includes('事') || text.includes('活动')) return 'event';
  if (text.includes('side') || text.includes('支')) return 'side';
  return 'side';
}

function normalizePriority(value = '') {
  const text = String(value).toLowerCase();
  if (text.includes('high') || text.includes('高') || text.includes('紧急') || text.includes('重要')) return 'high';
  if (text.includes('low') || text.includes('低') || text.includes('可选')) return 'low';
  return 'medium';
}

function parseScheduleText(text, fileName = '') {
  const lower = fileName.toLowerCase();

  if (lower.endsWith('.ics') || text.includes('BEGIN:VCALENDAR')) {
    return parseIcs(text);
  }

  if (lower.endsWith('.csv') || looksLikeCsv(text)) {
    return parseCsvSchedule(text);
  }

  return parsePlainTextSchedule(text);
}

function looksLikeCsv(text) {
  const firstLine = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine || (!firstLine.includes(',') && !firstLine.includes('"'))) {
    return false;
  }

  const header = firstLine.toLowerCase();
  return /title|course|name|category|type|time|location|课程|名称|类型|时间|地点/.test(header);
}

function parsePlainTextSchedule(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line
        .split(/\s*[|｜]\s*|\t+/)
        .map((part) => part.trim())
        .filter(Boolean);
      const [title = line, dueAt = '', location = '', note = '文本导入'] = parts;

      return {
        id: uid('quest'),
        title,
        category: inferPlainTextCategory(title, note),
        status: 'todo',
        priority: inferPlainTextPriority(title, note),
        xp: inferPlainTextXp(title, note),
        dueAt,
        location,
        note,
        templateId: '',
      };
    });
}

function inferPlainTextCategory(title, note) {
  const text = `${title} ${note}`;
  if (/考试|论文|实验|提交|作业/.test(text)) return 'main';
  if (/打卡|复习|预习|阅读/.test(text)) return 'daily';
  if (/讲座|活动|报名|会议|社团/.test(text)) return 'event';
  return 'side';
}

function inferPlainTextPriority(title, note) {
  const text = `${title} ${note}`;
  if (/紧急|重要|考试|截止|提交/.test(text)) return 'high';
  if (/可选|顺路|低/.test(text)) return 'low';
  return 'medium';
}

function inferPlainTextXp(title, note) {
  const category = inferPlainTextCategory(title, note);
  if (category === 'main') return 80;
  if (category === 'event') return 45;
  if (category === 'daily') return 25;
  return 35;
}

function parseCsvSchedule(text) {
  const rows = rowsToObjects(text);
  if (!rows.length) {
    return parsePlainTextSchedule(text);
  }

  return rows.map(csvRowToQuest);
}

function csvRowToQuest(row) {
  return {
    id: uid('quest'),
    title: row.title || row.course || row.name || row.课程 || row.名称 || '未命名课表任务',
    category: normalizeCategory(row.category || row.type || row.level || row.kind || row.类型 || row.等级),
    status: 'todo',
    priority: normalizePriority(row.priority || row.优先级 || 'medium'),
    xp: Number(row.xp || row.reward || row.奖励 || 30) || 30,
    dueAt: row.time || row.start || row.datetime || row.时间 || '',
    location: row.location || row.room || row.地点 || '',
    note: row.note || row.remark || row.teacher || row.备注 || '课表导入',
    templateId: '',
  };
}

function parseIcs(text) {
  const lines = text.split(/\r?\n/);
  const tasks = [];
  let event = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      event = {};
      continue;
    }

    if (line === 'END:VEVENT') {
      if (event) {
        tasks.push({
          id: uid('quest'),
          title: event.summary || '课表事件',
          category: 'daily',
          status: 'todo',
          priority: 'medium',
          xp: 25,
          dueAt: event.dtstart || '',
          location: event.location || '',
          note: event.description || 'ICS 导入',
          templateId: '',
        });
      }
      event = null;
      continue;
    }

    if (!event) {
      continue;
    }

    const [key, ...rest] = line.split(':');
    const value = rest.join(':').trim();
    const normalized = key.split(';')[0].toUpperCase();

    if (normalized === 'SUMMARY') event.summary = value;
    if (normalized === 'DTSTART') event.dtstart = value;
    if (normalized === 'LOCATION') event.location = value;
    if (normalized === 'DESCRIPTION') event.description = value;
  }

  return tasks;
}

export function renderImportsPanel(state) {
  const preview = state.imports.lastPreview ?? [];
  const draftText = state.imports.draftText ?? '';
  const hasPreview = preview.length > 0;

  return `
    <section class="panel-block">
      <div class="panel-heading">
        <h2>课表导入</h2>
        <span>CSV / ICS / 文本</span>
      </div>
      <div class="editor-form">
        <label>
          <span>导入文件</span>
          <input type="file" accept=".csv,.ics,.txt" data-action="import-schedule-file" />
        </label>
        <label>
          <span>粘贴文本课表</span>
          <textarea rows="5" name="scheduleText" placeholder="每行一个任务；可用 | 分隔：课程/任务 | 时间 | 地点 | 备注">${escapeHtml(draftText)}</textarea>
        </label>
        <div class="action-row">
          <button type="button" class="ghost-btn" data-action="preview-schedule-text">预览文本</button>
          <button type="button" class="primary-btn" data-action="commit-import-preview" ${hasPreview ? '' : 'disabled'}>生成任务</button>
        </div>
        <p class="hint">CSV 推荐字段：title, category, priority, xp, time, location, note。文件和文本都会先进入预览，不会立即写入任务栏。</p>
      </div>
    </section>

    <section class="panel-block">
      <div class="panel-heading">
        <h2>导入预览</h2>
        <span>${preview.length} 项</span>
      </div>
      <p class="hint">最新导入：${escapeHtml(state.imports.lastFileName || '暂无')}</p>
      <p class="hint">上次生成：${Number(state.imports.lastImportedCount || 0)} 项任务</p>
      <div class="preview-list">
        ${preview
          .map(
            (item) => `
              <article class="preview-card">
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.location || '无地点')}</p>
                <small>${escapeHtml(item.dueAt || '无时间')} / ${escapeHtml(item.category)}</small>
              </article>
            `,
          )
          .join('') || '<p class="empty">尚未导入课表。</p>'}
      </div>
    </section>
  `;
}

export { parseScheduleText };
