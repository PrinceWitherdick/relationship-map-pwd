import { describe, it, expect } from "vitest";
import { declarations, declared, readCss, readRepo, stripComments } from "../fakes/css.js";

// THE MAP TOOLS WINDOW: the footer's controls, stacked for a narrow window beside the canvas.
//
// Every button in it is one the footer already measured centred (`.relmap-tool`, `.relmap-heft-*`,
// `.relmap-add`, `.relmap-history`), so what this holds true is what is NEW: how the rows space what
// they hold, and the dial's name, which is the one piece of writing here that is not the footer's.
// Measured live in a browser at 1x, 1.25x and 1.5x as well; this keeps the rules that made it so.

const CSS = readCss();
const TEMPLATE = stripComments(readRepo("templates/dialogs/scene-tools.hbs"));

describe("the Map tools window's rows", () => {
	it("spaces each row of tools by its gap alone, with core's button margin taken off", () => {
		expect(declared(declarations(CSS, ".relmap-scene-tools-row"), "display")).toBe("flex");
		expect(declared(declarations(CSS, ".relmap-scene-tools-row"), "gap")).toBeTruthy();
		expect(declared(declarations(CSS, ".relmap-scene-tools-row > button"), "margin")).toBe("0");
		expect(declared(declarations(CSS, ".relmap-scene-tools-foot .relmap-history > button"), "margin")).toBe("0");
		expect(declared(declarations(CSS, ".relmap-scene-tools-foot > button"), "margin")).toBe("0");
	});

	it("lays the three picks out in even columns, and Arrange and Grow in even halves under them", () => {
		expect(declared(declarations(CSS, ".relmap-scene-tools-row--picks"), "grid-template-columns")).toBe("repeat(3, 1fr)");
		// One column per button there is: Arrange alone fills the row, Arrange and Grow share it evenly.
		const arrange = declarations(CSS, ".relmap-scene-tools-row--arrange");
		expect(declared(arrange, "grid-template-columns")).toBeNull();
		expect(declared(arrange, "grid-auto-flow")).toBe("column");
		expect(declared(arrange, "grid-auto-columns")).toBe("1fr");
		expect(declared(declarations(CSS, ".relmap-scene-tools-row--arrange > button"), "width")).toBe("100%");
		const button = declarations(CSS, ".relmap-scene-tools-row--picks > button");
		expect(declared(button, "width")).toBe("100%");
		// ⚠ Still `.relmap-tool`'s inline-grid, whose trimmed label it centres: never flex.
		expect(declared(button, "display") ?? "").not.toMatch(/flex/);
	});

	it("puts Undo and Redo in the foot, left of Add someone", () => {
		const foot = TEMPLATE.slice(TEMPLATE.indexOf('class="relmap-scene-tools-foot"'));
		expect(foot).toMatch(/data-relmap-action="undo"[\s\S]*data-relmap-action="redo"[\s\S]*data-relmap-action="add"/);
		expect(TEMPLATE.indexOf('data-relmap-action="undo"')).toBeGreaterThan(TEMPLATE.indexOf('class="relmap-scene-tools-foot"'));
		expect(TEMPLATE.indexOf('data-relmap-action="add"')).toBeGreaterThan(TEMPLATE.indexOf('class="relmap-scene-tools-foot"'));
		expect(TEMPLATE).not.toContain('data-relmap-action="window"');
		expect(declared(declarations(CSS, ".relmap-scene-tools-foot > .relmap-add"), "margin-inline-start")).toBe("auto");
	});

	// Draw lines, Group and Arrange are on the Scene controls' bar as well as in Map tools.
	it("hides none of the map's tools on the Scene controls' bar", () => {
		expect(CSS).not.toMatch(/#scene-controls-tools[^{]*data-tool="(lines|group|forces)"[^{]*\{[^}]*display\s*:\s*none/);
	});

	// Core sets a tooltip opening to the right flush right; the map's wrapped hints read from the left,
	// and only while the map's tools are up and one of the bar's buttons is pointed at or focused.
	it("sets the map's tool hints flush left, and no other tooltip", () => {
		const rule = CSS.match(/body:has\(([^{]*)\)\s*#tooltip\.text-right\s*\{([^}]*)\}/);
		expect(rule?.[1]).toContain('[data-control="relmap"][aria-pressed="true"]');
		expect(rule?.[1]).toContain("#scene-controls-tools button:is(:hover, :focus-visible)");
		expect(rule?.[2]).toMatch(/text-align\s*:\s*left/);
	});

	it("centres each dial's row on its middle", () => {
		const row = declarations(CSS, ".relmap-scene-tools-dialrow");
		expect(declared(row, "display")).toBe("grid");
		expect(declared(row, "align-items")).toBe("center");
	});

	// ⚠ A TRIMMED NAME IS A BLOCK, NEVER A FLEX OR GRID BOX: a trim on a box that lays out children
	// trims nothing the row can see.
	it("trims a dial's name to its capitals, as a block and not a flex or grid box", () => {
		const name = declarations(CSS, ".relmap-scene-tools-name");
		expect(name).toMatch(/text-box\s*:\s*trim-both cap alphabetic/);
		expect(name).toMatch(/padding-block\s*:\s*calc\(\(1lh - 1cap\) \/ 2\)/);
		expect(declared(name, "display") ?? "").not.toMatch(/flex|grid/);
		// A grid item of its row, which is what makes the span a block.
		expect(TEMPLATE).toMatch(/<div class="relmap-scene-tools-dialrow"[^>]*>\s*<span class="relmap-scene-tools-name">/);
	});

	it("draws its tools with the footer's own buttons", () => {
		for (const action of ["tool", "undo", "redo", "forces", "add"]) {
			expect(TEMPLATE).toMatch(new RegExp(`class="relmap-tool[^"]*"[^>]*data-relmap-action="${action}"`));
		}
		expect(TEMPLATE).toMatch(/<label class="relmap-foot-check"/);
	});
});

describe("the Map tools window's margin", () => {
	it("is 12px from the frame, with core's own content padding taken off", () => {
		expect(declared(declarations(CSS, ".relmap-scene-tools-app .window-content"), "padding")).toBe("0");
		expect(declared(declarations(CSS, ".relmap-scene-tools"), "padding")).toBe("12px");
	});
});

describe("the Map tools title bar", () => {
	it("shows every window's title-bar buttons at full strength, never dimmed", () => {
		const bar = declarations(CSS, ".relmap-dialog .window-header :is(.header-control, .header-button)");
		expect(declared(bar, "opacity")).toBeNull();
		expect(CSS).not.toMatch(/\.window-header[^{]*header-(?:button|control)[^{]*\{[^}]*opacity/);
	});

	it("is core's grey bar, as the map window's is, not the dialogs' slate one", () => {
		// The grey is the WINDOW's ground showing through core's bar, so the window's goes back as well.
		const frame = declarations(CSS, ".relmap-dialog.relmap-scene-tools-app.window-app");
		for (const prop of ["overflow", "border", "border-radius", "box-shadow"]) {
			expect(declared(frame, prop)).toBe("revert-layer");
		}
		// Core's denim, on a solid ground so nothing behind shows through, for both windows alike.
		const ground = declared(declarations(CSS, ":is(.relmap-app, .relmap-dialog.relmap-scene-tools-app).window-app"), "background");
		expect(ground).toMatch(/url\("\.\.\/\.\.\/\.\.\/ui\/denim075\.png"\) repeat, rgb\(/);
		const bar = declarations(CSS, ".relmap-dialog.relmap-scene-tools-app .window-header");
		for (const prop of ["background", "border-bottom", "color"]) expect(declared(bar, prop)).toBe("revert-layer");
		const title = declarations(CSS, ".relmap-dialog.relmap-scene-tools-app .window-header .window-title");
		for (const prop of ["font-family", "font-weight", "letter-spacing"]) expect(declared(title, prop)).toBe("revert-layer");
	});

	// CENTRED AS CORE CENTRES IT. Measured 2026-12-17 in headless Chromium, core's V1 app-window markup
	// under core's foundry2.css (v13 and v14, both themes) and this file, at 1x, 1.25x and 1.5x: Open
	// map's and Close's icons level with their words, and every label's capitals 0.5px above the bar's
	// middle, as on core's own windows (a 2px nudge was caught). That holds while this file moves
	// nothing on the bar, so nothing that places a line may be written here, or only handed back.
	it("leaves where the title and buttons sit to core", () => {
		const PLACING = ["padding", "padding-top", "padding-bottom", "margin", "margin-top", "margin-bottom",
			"height", "min-height", "line-height", "font-size", "top", "bottom", "transform", "translate",
			"align-items", "align-self", "vertical-align", "display", "text-box", "text-box-trim"];
		for (const selector of [
			".relmap-dialog .window-header",
			".relmap-dialog .window-header .window-title",
			".relmap-dialog .window-header :is(.header-control, .header-button)",
			".relmap-dialog.relmap-scene-tools-app .window-header",
			".relmap-dialog.relmap-scene-tools-app .window-header .window-title",
		]) {
			const said = declarations(CSS, selector);
			for (const prop of PLACING) expect([null, "revert-layer"], `${selector} { ${prop} }`).toContain(declared(said, prop));
		}
	});
});
