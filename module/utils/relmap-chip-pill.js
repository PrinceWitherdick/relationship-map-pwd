// ONE TAG CHIP ("Dead", "Noble") as the relationship map draws it, built in one place for every place
// that shows one: the board (the window hands its template each row's pills ready-made), the person
// bar's row of worn chips, and the chip form's preview.

import { inkPaint } from "../relmap/relmap-ink.js";
import { isChipImage, readChipIcon } from "../relmap/relmap-store.js";
import { escHtml as esc } from "./strings.js";

/** What a pill needs to be drawn: its words, its icon, and its ink as a class and an inline colour. */
export function chipPaint(chip, paint = {}) {
	const { inkKey, inkHex } = inkPaint(chip?.ink ?? "", paint);
	return { id: chip?.id ?? "", name: chip?.name ?? "", icon: chip?.icon ?? "", inkKey, inkHex };
}

/** The class a pill's ink is drawn by, and the inline colour riding on it ("" for one of the eight). */
export const inkClass = paint => `relmap-ink--${paint.inkKey}`;
export const inkStyle = paint => (paint.inkHex ? `--relmap-ink-raw:${paint.inkHex}` : "");

/**
 * A chip's icon as markup: its glyph, or its own image drawn as a mask in the chip's colour (see
 * relmap-store.js `isChipImage`), or "" for none.
 *
 * The image's address is written on the element's own style and not handed through a custom property:
 * a relative `url()` in a custom property is resolved against the STYLESHEET that reads it, which is
 * this module's, and "worlds/…/sigil.webp" would be looked for under modules/…/styles/.
 */
export function chipIconHtml(value) {
	// Through the store's own gate, whoever handed it over: what is drawn is what could have been stored.
	const icon = readChipIcon(value);
	if (!icon) return "";
	if (isChipImage(icon)) {
		const url = `url("${icon}")`;
		return `<i class="relmap-chip-img" style="${esc(`-webkit-mask-image:${url};mask-image:${url}`)}" aria-hidden="true"></i>`;
	}
	return `<i class="fas ${esc(icon)}" aria-hidden="true"></i>`;
}

/**
 * The pill's markup. A `<span>` on the board; the person bar makes it a `<button>` and adds its own
 * attributes (`attrs`, already escaped) after the class.
 *
 * @param {{name: string, icon?: string, inkKey: string, inkHex?: string}} paint  from `chipPaint`.
 */
export function chipPillHtml(paint, { tag = "span", attrs = "" } = {}) {
	const style = paint.inkHex ? ` style="${esc(inkStyle(paint))}"` : "";
	const icon = chipIconHtml(paint.icon);
	// No tooltip: the pill says its own name, and the face's tooltip lists every chip the person wears.
	return `<${tag} class="relmap-chip ${esc(inkClass(paint))}"${attrs}${style}>${icon}`
		+ `<span class="relmap-chip-text">${esc(paint.name)}</span></${tag}>`;
}
