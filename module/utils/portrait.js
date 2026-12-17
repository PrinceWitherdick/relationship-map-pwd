// The picture a person on a board is drawn with, or none.
//
// Foundry hands every actor a placeholder silhouette until somebody chooses art. Drawn inside a 72px
// circle it reads as a grey blob, which says nothing; a board draws its own person glyph instead, so
// "nobody has chosen a picture yet" looks like exactly that.

import { resolveSync } from "./foundry-compat.js";
import { localize } from "./i18n.js";

/** The placeholders core ships. Matched by their path, which is what ends up on an actor. */
const PLACEHOLDERS = [
	"icons/svg/mystery-man.svg",
	"icons/svg/mystery-man-black.svg",
];

/** Is this image the placeholder, or no image at all? */
export function isDefaultImg(img) {
	const src = String(img ?? "").trim();
	if (!src) return true;
	const known = [globalThis.CONST?.DEFAULT_TOKEN, ...PLACEHOLDERS].filter(Boolean);
	return known.some(path => src === path || src.endsWith(`/${path}`));
}

/**
 * The picture to draw, as `{src, style}`. `src` is null when there is no real art, which is what a
 * template's `{{#if img}}` is asking. `style` is always empty: it is kept so a caller that places the
 * picture has one shape to read whether or not a crop ever arrives.
 */
export function portraitOrNone(img) {
	return { src: isDefaultImg(img) ? null : String(img).trim(), style: "" };
}

/**
 * Who somebody on a board is, as every view of it shows them: the live actor's name and picture where
 * the node's uuid resolves, the stored ones otherwise.
 *
 * ONE ANSWER FOR THE WINDOW AND THE SCENE. Spelled in two places, the two once disagreed, and one
 * person stood on the same board under two names.
 *
 * `missing` is a person the map knows by uuid whose actor no longer resolves. A node with NO uuid is a
 * different thing, somebody typed onto the board who never had an actor, and is never missing.
 *
 * @param {object} [node]  a node of a normalized graph.
 * @returns {{name: string, actor: object|null, portrait: {src: string|null, style: string}, missing: boolean}}
 */
export function personOnBoard(node) {
	const actor = node?.uuid ? resolveSync(node.uuid) : null;
	return {
		name: actor?.name || node?.name || localize("RELMAP.someone"),
		actor,
		portrait: portraitOrNone(actor?.img ?? node?.img),
		missing: !!node?.uuid && !actor,
	};
}
