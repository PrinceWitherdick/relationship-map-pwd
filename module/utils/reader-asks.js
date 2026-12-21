// What a view asks the reader for itself: a yes-or-no question, and a file from core's browser. Kept
// apart from the edits (relmap/relmap-edits.js), which work out what a press MEANS: these are how a
// view puts a question, and a test answers them in its place.

import { localize } from "./i18n.js";
import { escHtml } from "./strings.js";
import { CTA_CLASS, themedDialogOptions } from "./window-theme.js";
import { hereRenderOptions, notifyNear } from "./detached-window.js";
import { filePicker } from "./foundry-compat.js";

/** May this reader open core's file browser? Asked afresh each time: the right can change under an open board. */
export function mayBrowseFiles() {
	return globalThis.game?.user?.can?.("FILES_BROWSE") !== false;
}

/**
 * Ask the reader a yes-or-no question in this module's own dialog.
 *
 * ⚠ A WIDTH OF ITS OWN, the text prompts' 420 (dialogs/content-picker.js). Core's `confirm` gives
 * itself 400 but `wait` gives nothing, and a window with no width grows to the body's sentence on
 * one line: the collection's delete ran most of the way across the screen.
 *
 * @param {{title: string, body: string, confirm: string, cancel: string, icon?: string,
 *          danger?: boolean}} q
 * @returns {Promise<boolean>} Whether the reader pressed the affirmative button.
 */
export async function confirmDialog({ title, body, confirm, cancel, icon, danger = false }) {
	const go = await foundry.applications.api.DialogV2.wait({
		...themedDialogOptions("relmap-confirm-dialog", title, icon),
		position: { width: 420 },
		content: `<p>${escHtml(body)}</p>`,
		buttons: [
			{ action: "go", label: confirm, default: true, class: danger ? "relmap-danger" : CTA_CLASS },
			{ action: "keep", label: cancel },
		],
	});
	return go === "go";
}

/**
 * Core's file browser, for a chip's own icon: opened on `current`, and `pick` told the path chosen.
 * Nothing is written: the chip form takes the path as if it had been typed.
 *
 * Browsed BEFORE it is drawn, so it can be drawn where the reader is: core's `render` browses first for
 * a picker that has not, and draws it in the main window, whatever it was asked.
 *
 * @param {string} current
 * @param {(path: string) => void} pick
 * @param {object} [opts]
 * @param {*} [opts.near]  where to say a right taken away (`notifyNear`).
 */
export async function browseChipImage(current, pick, { near = null } = {}) {
	const FilePicker = filePicker();
	if (!FilePicker) return;
	// The bar asks first and hides its button; said here too, for a right taken away in between.
	if (!mayBrowseFiles()) {
		notifyNear(near, "warn", localize("RELMAP.chips.browseGone"));
		return;
	}
	const picker = new FilePicker({ type: "image", current: current ?? "", callback: path => pick(path) });
	try {
		await picker.browse(undefined, { render: false });
		// In the browser window the reader is working in (`hereRenderOptions`), as `confirmDialog`'s is.
		await picker.render({ force: true, ...hereRenderOptions() });
	} catch (err) {
		console.warn("Relationship Map | could not open the file browser", err);
	}
}
