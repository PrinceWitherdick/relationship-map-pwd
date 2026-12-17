// Which of Foundry's two themes a window of this module is drawn in, and keeping it in step.
//
// ⚠ CORE FORCES EVERY V1 WINDOW LIGHT. Both v13 and v14 push `themed theme-light` onto an
// ApplicationV1's classes in its constructor unless `theme-dark` is already there
// (client/appv1/api/application-v1.mjs). The map window and the people chooser are V1 windows, so
// left alone they would come up light in a dark world. So they choose for themselves, at
// construction, from the same setting core reads for its own application windows: User Interface
// Configuration's "applications" colour scheme, falling back to the browser's preference the way
// core's `configureUI` does.
//
// AND THEY FOLLOW A CHANGE WHILE OPEN. Core re-themes its own windows when that setting changes or
// the operating system flips between light and dark; nothing re-themes a V1 window, so
// `installThemeFollower` does it for ours.
//
// The HIGH-CONTRAST board is this module's own client setting, carried as a class on the same root,
// for the same reason: every rule that paints the board for it hangs off that one class.

import { getBooleanSetting } from "../settings.js";
import { hereRenderOptions } from "./detached-window.js";

/** The class on the root of every window this module opens. Everything themed hangs off it. */
export const WINDOW_CLASS = "relmap-window";

/** The class that turns the high-contrast board on. */
export const HIGH_CONTRAST_CLASS = "relmap-high-contrast";

/**
 * The class on every DIALOG of ours, V1 or V2, and not on the map window: the skinned frame (title
 * bar, ground, footer) hangs off it. Core's own Create Actor dialog wears it too, when the map asks
 * for one (utils/create-person.js).
 */
export const DIALOG_CLASS = "relmap-dialog";

/**
 * The class on a dialog's confirm button: the slate fill (styles/relationship-map.css `.relmap-cta`),
 * so the press that answers the question is the one that looks like it. Every dialog of ours takes it
 * from here; core's Create Actor dialog is given the same fill by the stylesheet instead, keyed on
 * `.relmap-create-person-dialog` (utils/create-person.js says why).
 */
export const CTA_CLASS = "relmap-cta";

/**
 * A DialogV2's `window` option. The icon only when there is one: core draws `"icon" in window` as an
 * icon, an empty one included.
 */
export function dialogWindow(title, icon = "") {
	return icon ? { title, icon } : { title };
}

/**
 * What every DialogV2 of ours opens with: our chrome (`themedDialogClasses`), its title bar,
 * `rejectClose: false` (dismissing it means "no" rather than throwing), and the browser window the
 * reader is working in (`hereRenderOptions`), so a map popped out onto a second screen asks there.
 * One spelling, so the next dialog cannot leave one of them out.
 */
export function themedDialogOptions(cls, title, icon = "") {
	return {
		classes: themedDialogClasses(cls),
		window: dialogWindow(title, icon),
		rejectClose: false,
		renderOptions: hereRenderOptions(),
	};
}

/** "dark" or "light": the scheme core would give an application window right now. */
export function currentScheme() {
	let chosen = "";
	try {
		chosen = globalThis.game?.settings?.get?.("core", "uiConfig")?.colorScheme?.applications ?? "";
	} catch (_) {
		chosen = "";
	}
	if (chosen === "dark" || chosen === "light") return chosen;
	return globalThis.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
}

/** Whether this reader has asked for the high-contrast board. */
export function wantsHighContrast() {
	return getBooleanSetting("highContrast", false);
}

/** The theme classes a window of ours wears right now. */
export function themeClasses() {
	const classes = ["themed", `theme-${currentScheme()}`];
	if (wantsHighContrast()) classes.push(HIGH_CONTRAST_CLASS);
	return classes;
}

/**
 * Every class a window of ours opens with: the marker, the window's own, and the theme.
 *
 * The theme classes go LAST so core's constructor finds `theme-dark` when it looks, and adds its own
 * `theme-light` only when this reader really is in the light.
 */
export function windowClasses(...extra) {
	return [WINDOW_CLASS, ...extra, ...themeClasses()];
}

/**
 * The same list for a dialog of ours, which core does not re-theme either once it is open, with the
 * dialog skin's class in front.
 */
export function themedDialogClasses(...extra) {
	return windowClasses(DIALOG_CLASS, ...extra);
}

/** Put the current theme onto one window root. Returns true when anything changed. */
export function applyTheme(root) {
	if (!root?.classList) return false;
	const scheme = currentScheme();
	const contrast = wantsHighContrast();
	const was = root.classList.contains("theme-dark") ? "dark" : "light";
	const wasContrast = root.classList.contains(HIGH_CONTRAST_CLASS);
	root.classList.add("themed");
	root.classList.remove("theme-light", "theme-dark");
	root.classList.add(`theme-${scheme}`);
	root.classList.toggle(HIGH_CONTRAST_CLASS, contrast);
	return was !== scheme || wasContrast !== contrast;
}

/**
 * Re-theme every open window of ours, and let the ones that measure colours repaint.
 *
 * A board reads its ground off the page to keep a colour somebody chose legible on it
 * (relmap/relmap-ink.js), so a window whose theme changed is asked to `refreshTheme` itself.
 */
export function refreshOpenWindows() {
	for (const [root, app] of openWindows()) {
		if (applyTheme(root)) app?.refreshTheme?.();
	}
}

/**
 * Every open window of ours, as `[root, app]`; `app` is null where core has none for it.
 *
 * On the main page AND in every detached browser window (v14): a map popped out into one, or a
 * dialog that followed it there, is still ours to re-theme. Core's manager searches them all.
 */
export function openWindows() {
	const detached = globalThis.foundry?.applications?.detached;
	const doc = globalThis.document;
	const selector = `.${WINDOW_CLASS}`;
	let roots;
	if (typeof detached?.querySelectorAll === "function") roots = detached.querySelectorAll(selector);
	else if (doc?.querySelectorAll) roots = [...doc.querySelectorAll(selector)];
	else return [];
	return roots.map(root => [root, globalThis.ui?.windows?.[root.dataset?.appid] ?? null]);
}

/** Follow core's colour scheme and this module's high-contrast switch. Call once, from `init`. */
export function installThemeFollower() {
	Hooks.on("clientSettingChanged", key => {
		if (key === "core.uiConfig") refreshOpenWindows();
	});
	globalThis.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", () => refreshOpenWindows());
}
