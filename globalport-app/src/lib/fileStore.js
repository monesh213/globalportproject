/* Attachments live in IndexedDB (too big for localStorage). Falls back to memory. */
const memory = new Map();

function run(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('globalport', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('files', mode);
      const req = action(tx.objectStore('files'));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = () => reject(tx.error);
    };
  });
}

export async function saveFile(file) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  memory.set(id, file);
  try { await run('readwrite', s => s.put(file, id)); } catch { /* memory only */ }
  return { id, name: file.name, type: file.type };
}

export async function loadFile(id) {
  if (memory.has(id)) return memory.get(id);
  try { return await run('readonly', s => s.get(id)); } catch { return null; }
}

export async function deleteFile(id) {
  memory.delete(id);
  try { await run('readwrite', s => s.delete(id)); } catch { /* nothing stored */ }
}
