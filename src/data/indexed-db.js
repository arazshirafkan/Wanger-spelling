'use strict';
export function openDatabase(name, storeName, version = 1) {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined' || !indexedDB) return reject(new Error('IndexedDB is not available'));
    const request = indexedDB.open(name, version);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames || !db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to open IndexedDB database'));
  });
}
export async function getValue(name, storeName, key) {
  const db = await openDatabase(name, storeName);
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to read IndexedDB value'));
  });
}
export async function putValue(name, storeName, key, value) {
  const db = await openDatabase(name, storeName);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Unable to write IndexedDB value'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB write was aborted'));
  });
}
export async function getAllValues(name, storeName) {
  const db = await openDatabase(name, storeName);
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to read IndexedDB values'));
  });
}
export async function getAllKeys(name, storeName) {
  const db = await openDatabase(name, storeName);
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAllKeys();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Unable to read IndexedDB keys'));
  });
}
export async function deleteValue(name, storeName, key) {
  const db = await openDatabase(name, storeName);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Unable to delete IndexedDB value'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB delete was aborted'));
  });
}
