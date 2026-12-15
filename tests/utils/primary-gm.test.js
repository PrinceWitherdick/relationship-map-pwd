import { afterEach, describe, expect, it } from "vitest";
import { actsForDocument, isActingPrimaryGM, isPrimaryGM } from "../../module/utils/primary-gm.js";

const PLAYER = { id: "p1", isGM: false, active: true };
const GM = { id: "gm", isGM: true, active: true };
const GM2 = { id: "gm2", isGM: true, active: true };

/** A world with these users connected, seen from `me`'s client. */
function world(me, users) {
	globalThis.game = { user: me, users: Object.assign([...users], { activeGM: null }) };
}

afterEach(() => { delete globalThis.game; });

describe("isActingPrimaryGM", () => {
	// The whole reason it exists: with no GM connected, isPrimaryGM() is true on every client.
	it("is false for a player alone in the world, where isPrimaryGM() is true", () => {
		world(PLAYER, [PLAYER]);
		expect(isPrimaryGM()).toBe(true);
		expect(isActingPrimaryGM()).toBe(false);
	});

	it("is true for the primary GM", () => {
		world(GM, [PLAYER, GM, GM2]);
		expect(isActingPrimaryGM()).toBe(true);
	});

	it("is false for a second GM", () => {
		world(GM2, [PLAYER, GM, GM2]);
		expect(isActingPrimaryGM()).toBe(false);
	});

	// REVIEW 2026-12-14: read off a bare `game`, it threw before Foundry had made one.
	it("is false, and does not throw, before there is a game", () => {
		expect(isActingPrimaryGM()).toBe(false);
		expect(isPrimaryGM()).toBe(true);
	});
});

describe("actsForDocument", () => {
	const P2 = { id: "p2", isGM: false, active: true };
	const P3 = { id: "p3", isGM: false, active: true };
	const AWAY = { id: "p0", isGM: false, active: false };
	/** A board owned by these users. */
	const board = (...owners) => ({ testUserPermission: (user, level) => level === "OWNER" && owners.includes(user) });

	it("is the primary GM's while one is connected", () => {
		world(GM, [PLAYER, GM]);
		expect(actsForDocument(board(PLAYER))).toBe(true);
		world(PLAYER, [PLAYER, GM]);
		expect(actsForDocument(board(PLAYER))).toBe(false);
	});

	// REVIEW 2026-12-14: with no GM on, isPrimaryGM() is true everywhere, so every owner wrote.
	it("is ONE connected owner's with no GM on: the lowest id, the same on every client", () => {
		const doc = board(AWAY, PLAYER, P2, P3);
		world(PLAYER, [AWAY, PLAYER, P2, P3]);
		expect(actsForDocument(doc)).toBe(true);
		world(P2, [AWAY, PLAYER, P2, P3]);
		expect(actsForDocument(doc)).toBe(false);
		world(P3, [AWAY, PLAYER, P2, P3]);
		expect(actsForDocument(doc)).toBe(false);
	});

	it("passes over a connected player who does not own the board", () => {
		world(P2, [PLAYER, P2]);
		expect(actsForDocument(board(P2))).toBe(true);
	});

	it("is every client's for a document that cannot say who owns it", () => {
		world(P2, [PLAYER, P2]);
		expect(actsForDocument({})).toBe(true);
	});
});
