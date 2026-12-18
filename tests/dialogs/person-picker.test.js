import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";

// "NEW PERSON" INSIDE "ADD SOMEONE": the chooser's footer carries a second way out, `aside`, which
// settles the window on PICKED_ASIDE rather than on anybody. It replaced a button of its own on the
// map window's footer, which had run out of room.

const { PersonPickerDialog, PICKED_ASIDE } = await import("../../module/dialogs/PersonPickerDialog.js");

const ROOT = path.resolve(import.meta.dirname, "../..");
const template = Handlebars.compile(
	fs.readFileSync(path.join(ROOT, "templates/dialogs/person-picker.hbs"), "utf8"));

const footer = html => html.match(/<footer[\s\S]*?<\/footer>/)[0];

describe("the chooser's aside button", () => {
	const ASIDE = { label: "New person", icon: "fa-user-pen", hint: "Make a new actor" };

	it("is drawn first in the footer, unfilled, only when asked for", () => {
		const foot = footer(template({ aside: ASIDE, chooseIcon: "fa-check", chooseLabel: "Add", cancelLabel: "Cancel" }));
		expect(foot).toContain('data-person-picker="aside"');
		expect(foot.indexOf('data-person-picker="aside"')).toBeLessThan(foot.indexOf('data-person-picker="choose"'));
		expect(foot).toContain("New person");
		expect(foot).toContain("fa-user-pen");
		expect(foot).toMatch(/class="relmap-person-picker-aside"/);
		expect(footer(template({ chooseLabel: "Add" }))).not.toContain('data-person-picker="aside"');
	});

	it("settles the window on PICKED_ASIDE when pressed", () => {
		const dialog = { _aside: ASIDE, _resolveWith: vi.fn() };
		PersonPickerDialog.prototype._onButton.call(dialog, "aside", null);
		expect(dialog._resolveWith).toHaveBeenCalledWith(PICKED_ASIDE);
	});

	it("does nothing on a chooser that was not given one", () => {
		const dialog = { _aside: null, _resolveWith: vi.fn() };
		PersonPickerDialog.prototype._onButton.call(dialog, "aside", null);
		expect(dialog._resolveWith).not.toHaveBeenCalled();
	});
});
