import { describe, it, expect } from "vitest";
import { readCss, declarations } from "../fakes/css.js";

// HOW TALL A PRESS IN A DIALOG'S FOOTER IS.
//
// Every modal this module opens wears `.relmap-dialog`, and its footer is one of two: core's
// `.form-footer` (every DialogV2, core's Create Actor included) or the people chooser's
// `.relmap-rail-nav`. Both are meant to be as tall as their padding makes them, so the same press
// is one height in every window and no taller than the field above it.
//
// Core sizes a button by `--button-size` TWICE, as `height` and as `min-height`, and in a DialogV2
// footer that size is 1.25 field heights: 40px against a 32px field. Undoing `height` alone leaves
// the floor standing, and the footer comes out the heavier half of a two-line question. A browser
// renders that without complaint, which is why it is asserted here.

const CSS = readCss();

/** The value one selector declares for one property, across every rule that names it. */
function declared(selector, property) {
	const body = declarations(CSS, selector);
	if (body === null) return null;
	const found = [...body.matchAll(new RegExp(`(?:^|[;{\\s])${property}\\s*:\\s*([^;]+);`, "g"))];
	return found.length ? found[found.length - 1][1].trim().replace(/\s+/g, " ") : null;
}

// THE CHOOSER'S FOOTER WORDS (New person, the confirm, Cancel) are trimmed to their capitals: centring
// their line box left them 1.6-1.9px high in Signika (ink, live Foundry 14, 1x to 1.5x), and with the
// trim 0.2-1.0px. The padding has to come with the trim, or every footer button shrinks. The
// yes-or-no questions' words (`confirmDialog`: Grow Scene to fit, the deletes) are trimmed with them:
// 1.3px high untrimmed, 0.5px trimmed (audit, live Foundry 14, 1x to 1.5x).
describe("the people chooser's and the yes-or-no questions' footer words", () => {
	it("are trimmed to their capitals, with the height padded back, behind @supports", () => {
		expect(CSS).toMatch(/@supports \(text-box: trim-both cap alphabetic\) \{\s*\.relmap-confirm-dialog \.form-footer button > span,\s*\.relmap-rail-nav button > span \{\s*text-box: trim-both cap alphabetic;\s*padding-block: calc\(\(1lh - 1cap\) \/ 2\);/);
	});
});

// THE PICTURE CROP WINDOW'S PRESSES: its footer words, trimmed as the questions' are, and Whole picture
// on the window itself, which is trimmed on the button and so must be a block, never a flex box (core's
// buttons are flex, and a trim on a box that lays out children trims nothing).
describe("the picture crop window's presses", () => {
	it("trims the footer words to their capitals, with the height padded back, behind @supports", () => {
		expect(CSS).toMatch(/@supports \(text-box: trim-both cap alphabetic\) \{\s*\.relmap-picture-crop-dialog \.form-footer button > span \{\s*text-box: trim-both cap alphabetic;\s*padding-block: calc\(\(1lh - 1cap\) \/ 2\);/);
	});

	it("trims Whole picture on an inline-block button, with its padding put back", () => {
		expect(declared(".relmap-crop-whole", "display")).toBe("inline-block");
		expect(declared(".relmap-crop-whole", "text-box")).toBe("trim-both cap alphabetic");
		expect(declared(".relmap-crop-whole", "padding-block")).toBe("calc(6px + (1lh - 1cap) / 2)");
		expect(declared(".relmap-crop-whole", "height")).toBe("auto");
		expect(declared(".relmap-crop-whole", "min-height")).toBe("0");
	});
});

describe("dialog footer buttons", () => {
	for (const selector of [".relmap-dialog .form-footer button", ".relmap-rail-nav button"]) {
		it(`take their height from their padding: ${selector}`, () => {
			expect(declared(selector, "height")).toBe("auto");
			expect(declared(selector, "min-height")).toBe("0");
		});
	}
});
