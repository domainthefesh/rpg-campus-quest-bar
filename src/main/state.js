const fs = require('fs/promises');
const path = require('path');

function getStateFile(app) {
  return path.join(app.getPath('userData'), 'rpg-campus-quest-bar-state.json');
}

async function loadState(app, fallbackState) {
  const file = getStateFile(app);

  try {
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...fallbackState, ...parsed };
  } catch (error) {
    return fallbackState;
  }
}

async function saveState(app, state) {
  const file = getStateFile(app);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(state, null, 2), 'utf8');
  return { ok: true };
}

module.exports = {
  loadState,
  saveState,
};
