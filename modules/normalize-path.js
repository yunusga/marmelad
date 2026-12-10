/**
 * Рекурсивно обходит объект/массив и заменяет '\' на '/'
 * в строках, начинающихся с 'marmelad'.
 *
 * @param {*} value
 * @param {WeakSet<object>} [seen] - защита от циклических ссылок
 * @returns {*}
 */
function normalizeMarmeladPaths(value, seen = new WeakSet()) {
  if (typeof value === 'string') {
    return value.startsWith('marmelad') ? value.replace(/\\/g, '/') : value;
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return value;
  }
  seen.add(value);

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      value[i] = normalizeMarmeladPaths(value[i], seen);
    }
    return value;
  }

  for (const key of Object.keys(value)) {
    value[key] = normalizeMarmeladPaths(value[key], seen);
  }

  return value;
}

module.exports = { normalizeMarmeladPaths };
