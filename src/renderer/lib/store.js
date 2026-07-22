const STORE_KEY = 'rpg-campus-quest-bar:v1';

function clone(value) {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value));
}

export function createStore(initialState) {
  let state = clone(initialState);
  const listeners = new Set();
  let saveTimer = null;

  async function load() {
    try {
      if (window.rpgCampus?.storage?.load) {
        const persisted = await window.rpgCampus.storage.load();
        if (persisted) {
          state = { ...state, ...persisted };
        }
      } else {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) {
          state = { ...state, ...JSON.parse(raw) };
        }
      }
    } catch (error) {
      console.warn('Failed to load state.', error);
    }

    emit();
    return state;
  }

  function emit() {
    listeners.forEach((listener) => listener(clone(state)));
  }

  function persistSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        if (window.rpgCampus?.storage?.save) {
          await window.rpgCampus.storage.save(state);
        } else {
          localStorage.setItem(STORE_KEY, JSON.stringify(state));
        }
      } catch (error) {
        console.warn('Failed to save state.', error);
      }
    }, 150);
  }

  function setState(nextState) {
    state = typeof nextState === 'function' ? nextState(clone(state)) : nextState;
    emit();
    persistSoon();
    return state;
  }

  function update(recipe) {
    return setState((current) => {
      const draft = clone(current);
      recipe(draft);
      return draft;
    });
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(clone(state));
    return () => listeners.delete(listener);
  }

  function replace(nextState) {
    state = clone(nextState);
    emit();
    return state;
  }

  function getState() {
    return clone(state);
  }

  return {
    load,
    getState,
    setState,
    update,
    replace,
    subscribe,
  };
}
