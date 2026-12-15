// Local recording persistence orchestration. Audio blobs remain in IndexedDB.
export function createRecordingStore({
  getAllValues,
  getAllKeys,
  putValue,
  deleteValue,
  createObjectURL
}) {
  const recs = {};

  async function load() {
    try {
      const [values, keys] = await Promise.all([
        getAllValues('sp_rec', 'r'),
        getAllKeys('sp_rec', 'r')
      ]);
      keys.forEach((key, index) => {
        recs[key] = createObjectURL(values[index]);
      });
    } catch (error) {
      // Preserve the existing best-effort startup behavior for local recordings.
    }
  }

  async function save(word, blob) {
    await putValue('sp_rec', 'r', word, blob);
    recs[word] = createObjectURL(blob);
  }

  async function remove(word) {
    await deleteValue('sp_rec', 'r', word);
    delete recs[word];
  }

  return { recs, load, save, remove };
}
