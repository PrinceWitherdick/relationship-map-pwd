import { afterEach, describe, expect, it } from "vitest";
import { touchesFlag, touchesKey } from "../../module/utils/touches-flag.js";
import { MODULE_ID } from "../../module/module-id.js";

afterEach(() => { delete globalThis.foundry; });

describe("touchesFlag", () => {
	it("counts a write and a removal of the flag, and nothing else", () => {
		expect(touchesFlag({ flags: { [MODULE_ID]: { relationshipMap: {} } } }, "relationshipMap")).toBe(true);
		expect(touchesFlag({ flags: { [MODULE_ID]: { "-=relationshipMap": null } } }, "relationshipMap")).toBe(true);
		expect(touchesFlag({ flags: { [MODULE_ID]: { relationshipMapX: {} } } }, "relationshipMap")).toBe(false);
		expect(touchesFlag({ flags: { other: { relationshipMap: {} } } }, "relationshipMap")).toBe(false);
		expect(touchesFlag({ name: "x" }, "relationshipMap")).toBe(false);
		expect(touchesFlag(undefined, "relationshipMap")).toBe(false);
	});

	// Rubbing out the whole scope takes every flag in it, in either core's spelling.
	it("counts the module's whole flag scope being removed", () => {
		expect(touchesFlag({ flags: { [`-=${MODULE_ID}`]: null } }, "relationshipMap")).toBe(true);
		class ForcedDeletion {}
		globalThis.foundry = { data: { operators: { ForcedDeletion } } };
		expect(touchesFlag({ flags: { [MODULE_ID]: new ForcedDeletion() } }, "relationshipMap")).toBe(true);
		expect(touchesFlag({ flags: { [`-=other`]: null } }, "relationshipMap")).toBe(false);
	});

	it("touchesKey reads one level", () => {
		expect(touchesKey({ "-=chips": null }, "chips")).toBe(true);
		expect(touchesKey({ chipsX: 1 }, "chips")).toBe(false);
		expect(touchesKey(null, "chips")).toBe(false);
	});
});
