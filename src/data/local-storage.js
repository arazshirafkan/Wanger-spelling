// Local persistence primitives for the versioned per-account record namespace.
export const namespaceStorageKey = namespace => 'sp2_' + namespace;

export function loadNamespace(storage, namespace) {
  try {
    return JSON.parse(storage.getItem(namespaceStorageKey(namespace))) || {};
  } catch (error) {
    return {};
  }
}

export function saveNamespace(storage, namespace, records) {
  storage.setItem(namespaceStorageKey(namespace), JSON.stringify(records));
}

export function removeNamespace(storage, namespace) {
  storage.removeItem(namespaceStorageKey(namespace));
}

export function readSelectedProfile(storage) {
  return storage.getItem('sp_pf') || '';
}

export function writeSelectedProfile(storage, profileId) {
  storage.setItem('sp_pf', profileId);
}
