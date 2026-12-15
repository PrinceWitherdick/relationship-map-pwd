// ── Primary-GM guard ────────────────────────────────────────────────────────
// With several GMs (or Assistant GMs) connected, a write nobody asked for -- tidying a board's dead
// lines, catching up a stale saved name or picture -- must run on exactly ONE client, or two GMs race
// the same write. This resolves that one GM the same way everywhere: Foundry's designated activeGM
// when present, else the first active GM user (and true when there is no active GM at all, so a lone
// client still acts).
//
// Read through `globalThis.game`, so a caller that runs before Foundry has made `game` (an early hook,
// a test with no fake) is answered "no" rather than thrown at.

/** The primary GM user (activeGM, else the first active GM), or null when no GM is connected. */
export function primaryGM() {
	const users = globalThis.game?.users;
	return users?.activeGM ?? users?.find?.(user => user.active && user.isGM) ?? null;
}

export function isPrimaryGM() {
	const gm = primaryGM();
	return !gm || gm.id === globalThis.game?.user?.id;
}

/**
 * Whether THIS client is a connected GM and the primary one: the gate for a write only a GM may make,
 * such as catching up every board's saved names and pictures.
 *
 * `isPrimaryGM()` alone is true on every client when no GM is connected, so on its own it hands a
 * player alone in the world the GM's writes, and each one fails.
 */
export function isActingPrimaryGM() {
	return !!globalThis.game?.user?.isGM && isPrimaryGM();
}

/**
 * Whether THIS client is the one to make a tidying write to `doc` that any owner of it may make, such
 * as rubbing a board's dead lines out: the primary GM while one is connected, and otherwise ONE of the
 * connected owners of that document -- the one with the lowest user id, so every client agrees.
 *
 * ⚠ NOT `isPrimaryGM()`, which with no GM connected is true on every client: three players who own a
 * map opening it together would each send the same write to every board, the race the guard exists
 * to prevent. A document that cannot say who owns it is left to every client, as before.
 */
export function actsForDocument(doc) {
	const gm = primaryGM();
	const me = globalThis.game?.user;
	if (gm) return gm.id === me?.id;
	if (!me) return false;
	if (typeof doc?.testUserPermission !== "function") return true;
	const owners = (globalThis.game?.users?.filter?.(user => user.active && doc.testUserPermission(user, "OWNER")) ?? [])
		.map(user => user.id)
		.sort();
	return !owners.length || owners[0] === me.id;
}
