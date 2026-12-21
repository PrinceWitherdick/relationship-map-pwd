// Every word on the four bars that float over a board: the line's, the group's, the person's and
// Arrange's.
//
// THE BARS CARRY NO I18N OF THEIR OWN (utils/relmap-board-bar.js), so every word they show arrives on
// the markup a render lays down, and these are those words. Written once because two views lay the
// bars down: the map's window (its `getData`), and a Scene showing the board (scene/scene-bars.js),
// which renders the same template for its bars alone. One list, so a word added for one is never a
// hole in the other.

import { format, localize } from "../utils/i18n.js";
import { TIE_DIR_ICONS } from "../utils/relmap-tie-bar.js";
import { RELMAP_CAPTION_PX } from "../utils/relmap-geometry.js";
import {
	RELMAP_CHIP_ICONS, RELMAP_CHIP_NAME_MAX, RELMAP_DASHES, RELMAP_DIRS, RELMAP_GROUP_DASHES, RELMAP_GROUP_SHAPES,
	RELMAP_INKS, RELMAP_LABEL_MAX, RELMAP_SIDES, RELMAP_SUBTITLE_LINES, RELMAP_SUBTITLE_MAX, RELMAP_SIZES,
	RELMAP_SIZE_MAX, RELMAP_SIZE_MIN,
} from "./relmap-store.js";
import { RELMAP_INK_ACROSS, RELMAP_INK_PRESETS, legibleHex } from "./relmap-ink.js";
import { RELMAP_PULL_BASE, RELMAP_PULL_MAX, RELMAP_PULL_MIN, getPull } from "./relmap-forces.js";
import { mayBrowseFiles } from "../utils/reader-asks.js";

/**
 * One stepped dial written after a press: the weights' and Arrange's Pull. `sel` picks the dial's
 * three buttons, told apart by `data-relmap-step` (-1, 0 the readout, 1).
 *
 * AT THE BASE THERE IS NOWHERE TO GO BACK TO, so the readout stops being a button and goes on being a
 * readout. `aria-disabled` and not `disabled`: a screen reader moving through this corner should still
 * meet the number, and a disabled button is skipped by some of them entirely.
 *
 * THE TWO ARROWS GO DEAD AT THE ENDS rather than pressing to no effect. The dial's reader holds the
 * value inside the bounds whatever arrives, so this only tells the reader what that gate is about to do.
 */
export function paintDial(root, sel, { pct, min, max, base, now }) {
	const button = step => root.querySelector(`${sel}[data-relmap-step="${step}"]`);
	const readout = button("0");
	if (readout) {
		readout.textContent = `${pct}%`;
		readout.setAttribute("aria-disabled", String(pct === base));
		readout.setAttribute("aria-label", now);
	}
	const down = button("-1");
	if (down) down.disabled = pct <= min;
	const up = button("1");
	if (up) up.disabled = pct >= max;
}

/** What the Pull dial's readout says, and what is announced when it moves: "Pull: 120%". */
export function pullNowWords(pct) {
	return format("RELMAP.forces.pullNow", { pct });
}

/**
 * Arrange's Pull dial at one setting: the number, which ends it is at, and its buttons' words.
 *
 * @param {number} [pull]  the dial, as a percentage (`getPull`).
 */
function pullDial(pull = getPull()) {
	return {
		pct: pull,
		atMin: pull <= RELMAP_PULL_MIN,
		atMax: pull >= RELMAP_PULL_MAX,
		atBase: pull === RELMAP_PULL_BASE,
		down: localize("RELMAP.forces.pullDown"),
		up: localize("RELMAP.forces.pullUp"),
		now: pullNowWords(pull),
		reset: localize("RELMAP.forces.pullReset"),
	};
}

/** Arrange's Pull dial written onto its bar after a press, at `pull`. */
export function paintPull(bar, pull = getPull()) {
	paintDial(bar, "[data-relmap-action='pull']", {
		pct: pull, min: RELMAP_PULL_MIN, max: RELMAP_PULL_MAX, base: RELMAP_PULL_BASE,
		now: pullNowWords(pull),
	});
}

/**
 * The bars' words, keyed as the template reads them.
 *
 * @param {object} [opts]
 * @param {Array<number[]>|null} [opts.grounds]  the reader's board grounds, so a colour nobody named is
 *        shown in the palette at a tone that can be followed on it (`legibleHex`).
 */
export function barWords({ grounds = null } = {}) {
	return {
		forceBar: {
			label: localize("RELMAP.forces.bar"),
			pullName: localize("RELMAP.forces.pull"),
			pullHint: localize("RELMAP.forces.pullHint"),
			...pullDial(getPull()),
			keep: localize("RELMAP.forces.keep"),
			keepHint: localize("RELMAP.forces.keepHint"),
			back: localize("RELMAP.forces.back"),
			backHint: localize("RELMAP.forces.backHint"),
		},
		groupBar: {
			label: localize("RELMAP.groups.bar"),
			name: localize("RELMAP.groups.name"),
			placeholder: localize("RELMAP.groups.placeholder"),
			ink: localize("RELMAP.groups.ink"),
			shape: localize("RELMAP.groups.shape"),
			shapes: RELMAP_GROUP_SHAPES.map(key => ({
				key,
				name: localize(`RELMAP.groups.shapes.${key}`),
				icon: key === "oval" ? "far fa-circle" : "far fa-square",
			})),
			// The stroke, in the line bar's own words and drawn with its own sample: one stroke
			// is one name wherever it is chosen.
			dash: localize("RELMAP.groups.dash"),
			dashes: RELMAP_GROUP_DASHES.map(key => ({ key, name: localize(`RELMAP.dashes.${key}`) })),
			add: localize("RELMAP.groups.addSelected"),
			take: localize("RELMAP.groups.takeSelected"),
			drop: localize("RELMAP.groups.drop"),
		},
		// THE LABEL UNDER A PERSON'S NAME, and the one field its bar holds. One name for both: the
		// bar holds nothing but that field, so the group and the field answer to the same words.
		personBar: {
			label: localize("RELMAP.subtitle.field"),
			placeholder: localize("RELMAP.subtitle.placeholder"),
			maxLength: RELMAP_SUBTITLE_MAX,
			lines: RELMAP_SUBTITLE_LINES,
			hint: format("RELMAP.subtitle.hint", { max: RELMAP_SUBTITLE_LINES }),
			// WHERE THE NAME, LABEL AND CHIPS GO, one radio per side, and whether the label is italic.
			// Nothing on this part of the bar is written until Save.
			where: localize("RELMAP.subtitle.where"),
			// Above first, as the reader asked, then below, left and right. The store's list is not reordered.
			sides: ["above", "below", "left", "right"].filter(key => RELMAP_SIDES.includes(key))
				.map(key => ({ key, name: localize(`RELMAP.subtitle.side.${key}`) })),
			italic: localize("RELMAP.subtitle.italic"),
			save: localize("RELMAP.subtitle.save"),
			close: localize("RELMAP.subtitle.close"),
			// THE CHIPS' WORDS. `edit` and `off` are PATTERNS with `{chip}` left in: the bar fills in
			// which chip, and carries no i18n of its own.
			chips: {
				add: localize("RELMAP.chips.add"),
				newChip: localize("RELMAP.chips.newChip"),
				menuHeading: localize("RELMAP.chips.menuHeading"),
				edit: localize("RELMAP.chips.edit"),
				off: localize("RELMAP.chips.off"),
				name: localize("RELMAP.chips.name"),
				namePlaceholder: localize("RELMAP.chips.namePlaceholder"),
				nameMax: RELMAP_CHIP_NAME_MAX,
				colour: localize("RELMAP.chips.colour"),
				colourOwn: localize("RELMAP.chips.colourOwn"),
				icon: localize("RELMAP.chips.icon"),
				preview: localize("RELMAP.chips.preview"),
				save: localize("RELMAP.chips.save"),
				cancel: localize("RELMAP.chips.cancel"),
				delete: localize("RELMAP.chips.delete"),
				// "No icon" leads the grid; its key is the empty icon a chip stores.
				icons: [
					{ key: "", glyph: "fa-ban", name: localize("RELMAP.chips.noIcon") },
					...RELMAP_CHIP_ICONS.map(key => ({ key, glyph: key, name: localize(`RELMAP.chips.icons.${key}`) })),
				],
				// AN ICON OF THE TABLE'S OWN, as a path. Core's file browser shows nothing to somebody who
				// may not browse files (a plain Player, by default), so they get the box without the button
				// (hidden, not left out: the bar asks again each time the form opens).
				// ⚠ NO `maxlength` ON THE BOX: it would cut a long address pasted in without a word, and
				// the half left over could still look like a path. The bar says one is too long instead.
				image: localize("RELMAP.chips.image"),
				imagePlaceholder: localize("RELMAP.chips.imagePlaceholder"),
				browse: localize("RELMAP.chips.browse"),
				canBrowse: mayBrowseFiles(),
			},
		},
		// ⚠ THE TIE BAR'S SHELL, AND ONLY ITS SHELL. Everything about it that depends on WHICH
		// line is open -- which colour the chooser shows, what the two arrow buttons are called, which
		// way they point -- is written by `RelmapTieBar` when it opens, because a render knows
		// nothing about a line the reader has not clicked yet. What is settled here is the part
		// that never changes: the eight colours to choose between, the two kinds of stroke, and the
		// field.
		maxLength: RELMAP_LABEL_MAX,
		labelField: localize("RELMAP.labelField"),
		// The writing box's prompt. It stays while the box is focused (the stylesheet says why),
		// because it is what tells a reader that clicking a line lets them write on it.
		labelHint: localize("RELMAP.labelHint"),
		inkLabel: localize("RELMAP.inkField"),
		dirLabel: localize("RELMAP.dirField"),
		dashLabel: localize("RELMAP.dashField"),
		inks: RELMAP_INKS.map(key => ({ key, name: localize(`RELMAP.inks.${key}`) })),
		// The word the bar puts beside its disc, and its spoken name. A PATTERN and not a
		// finished phrase: which colour it names changes with every line the reader clicks, and
		// `RelmapTieBar` has no i18n in it to build one with -- see `_said` there.
		inkNamed: localize("RELMAP.inkNamed"),
		// THE REST OF THE WHEEL, under the eight: forty colours nobody named, each stored and
		// drawn as exactly what a hex typed into the picker is. See `RELMAP_INK_PRESETS`, which
		// says why they are frozen hexes and what a preset costs against one of the eight.
		//
		// ⚠ NAMED HERE AND NOWHERE ELSE. `RelmapTieBar` has no i18n in it, so a swatch's name has
		// to arrive on the swatch -- and these need one more than anything else in this window
		// does, because the words came off the discs when this became a grid, and a tooltip
		// reading "#0c6d78" is not a name to anybody choosing by reading.
		inkPresets: RELMAP_INK_PRESETS.map(({ key, hex }) => ({
			hex, show: legibleHex(hex, grounds), name: localize(`RELMAP.inkPresets.${key}`),
		})),
		// How wide the palette is laid out, which is the ARROW KEYS as much as the stylesheet:
		// Up and Down step by a row, and this is what a row is. See `RELMAP_INK_ACROSS`.
		inkAcross: RELMAP_INK_ACROSS,
		// THE LAST ROW OF THE PALETTE, and deliberately NOT part of `RELMAP_INKS`: that is the
		// eight this system ships and a test holds it to the eight the stylesheet paints. These
		// are the colours the table has typed for itself on THIS board, which the bar fills in
		// from `inksInUse` -- so what the render supplies is the empty slots and the words.
		inkCustomSlots: [...Array(RELMAP_INK_ACROSS).keys()],
		inkCustomHeading: localize("RELMAP.inkCustomHeading"),
		inkCustomNamed: localize("RELMAP.inkCustomNamed"),
		inkCustomField: localize("RELMAP.inkCustomField"),
		// From `RELMAP_DIRS` and not four buttons written out by hand, which is what the ink and
		// dash groups beside it already do: a direction the store knows and the template does not
		// is a stored answer with no button, and `markChosen` carries a defensive branch for
		// exactly that drift. The two one-way icons are rewritten on open from where the faces
		// actually sit -- see `_nameDirs` -- so these are only what they are BUILT with.
		dirs: RELMAP_DIRS.map(key => ({
			key, icon: TIE_DIR_ICONS[key], name: localize(`RELMAP.dirs.${key}`),
		})),
		// No icon: each of these DRAWS the line it means, from the stylesheet. See the template,
		// and `--relmap-dotted` / `--relmap-dashed` for the patterns they are drawn with.
		//
		// ⚠ THE ORDER IS `RELMAP_DASHES`' OWN and is read down the panel: whole, broken, barely.
		// A third answer is what turned this row of presses into a chooser -- three 26px squares
		// on a strip that floats over the drawing is a third of the bar spent on the question a
		// table asks least, and the panel costs the width only while it is open.
		dashes: RELMAP_DASHES.map(key => ({
			key, name: localize(`RELMAP.dashes.${key}`),
		})),
		// The spoken name of whichever stroke the open line has, as a PATTERN: which one that is
		// changes with every line the reader clicks, and `RelmapTieBar` has no i18n in it to
		// build a phrase with. The colour's trigger is given its own the same way -- see `_said`.
		dashNamed: localize("RELMAP.dashNamed"),
		// HOW BIG THE WRITING IS, from `RELMAP_SIZES` and not five rows written out by hand, for
		// the reason the inks and the strokes are: a step the store would keep and the template
		// does not offer is an answer a reader can be looking at and cannot choose.
		//
		// ⚠ THE VALUE IS THE NUMBER ITSELF, in board pixels, and it is the same number twice
		// over: the row is marked by it and the sample in that row is SET in it, so what a
		// reader is choosing between is what they are looking at.
		sizeLabel: localize("RELMAP.sizeField"),
		sizes: RELMAP_SIZES.map(({ key, px }) => ({
			px, name: localize(`RELMAP.sizes.${key}`),
		})),
		// The spoken name of whichever size the open line is set in, as a PATTERN, exactly as
		// the colour and the stroke are given theirs. See `_said` in the bar.
		sizeNamed: localize("RELMAP.sizeNamed"),
		// What the trigger shows before a line has been clicked. The bar rewrites it on every
		// open; this is here so the first paint is a number rather than a hole.
		sizeBase: RELMAP_CAPTION_PX,
		// The bounds on a size somebody types, said to the browser as well so the spinner cannot
		// walk out of them. `readSize` is still what holds a TYPED number to them: an input's
		// `min` is a hint to the control, not a promise about its value.
		sizeMin: RELMAP_SIZE_MIN,
		sizeMax: RELMAP_SIZE_MAX,
		sizeOwnLabel: localize("RELMAP.sizeOwnLabel"),
		sizeOwnField: localize("RELMAP.sizeOwnField"),
		tie: {
			label: localize("RELMAP.tie.label"),
			rub: localize("RELMAP.tie.rub"),
		},
	};
}
