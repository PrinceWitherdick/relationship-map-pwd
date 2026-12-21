// Find-or-create, with no twins. A writer that looks a document up and creates it when nothing is
// found makes two of it when two writers overlap (two presses of Show on a Scene for one board, before
// the first Scene has landed): both find nothing, and both create. So a create runs once per key on
// this client, and a second ask while the first is in flight waits for that one instead of making
// another.

/** key -> the create in flight for it. */
const _creating = new Map();

/**
 * Run `make` for `key` unless a create for the same key is already in flight, in which case answer
 * with that one's result. The key is let go once the create settles, failed or not.
 * @template T
 * @param {string} key
 * @param {() => Promise<T>|T} make
 * @returns {Promise<T>}
 */
export function createOnce(key, make) {
	if (_creating.has(key)) return _creating.get(key);
	const pending = Promise.resolve().then(make).finally(() => _creating.delete(key));
	_creating.set(key, pending);
	return pending;
}
