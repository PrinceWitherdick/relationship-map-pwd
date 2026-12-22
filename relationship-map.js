// Relationship Map - by PWD
//
// A shared board of who knows whom: portraits joined by curved, labelled, coloured lines, one map per
// JournalEntry and one named board per page, that every player at the table can draw on.
//
// Everything this file does is wiring. The maps live in module/relmap/, the window in
// module/dialogs/RelationshipMapWindow.js, and the stylesheet in styles/relationship-map.css.

import { MODULE_ID } from "./module/module-id.js";
import { registerSettings } from "./module/settings.js";
import { createRelationshipMapEntrySheetClass } from "./module/journal/RelationshipMapEntrySheet.js";
import { RELMAP_SHEET_CLASS, canCreateRelationshipMap, getRelationshipMap } from "./module/relmap/relmap-doc.js";
import { chooseRelationshipMap, mapToOpen, promptForNewRelationshipMap } from "./module/relmap/relmap-make.js";
import { openRelationshipMap } from "./module/dialogs/RelationshipMapWindow.js";
import { addOpenMapsButton, hideRelationshipMapRows } from "./module/hooks/journal-directory-maps.js";
import { installThemeFollower, openWindows, refreshOpenWindows } from "./module/utils/window-theme.js";
import { installWindowRestore } from "./module/utils/window-restore.js";
import { guardDialogClose, trackReaderWindow } from "./module/utils/detached-window.js";
import { localize } from "./module/utils/i18n.js";
import { keepDeadChipsCurrent, keepSavedFacesCurrent, sweepStaleFaces } from "./module/relmap/relmap-faces.js";
import { deathEffectActor } from "./module/relmap/relmap-dead.js";
import { setChipTextMeasure } from "./module/utils/relmap-geometry.js";
import { canvasChipMeasure } from "./module/utils/relmap-chip-measure.js";
import { RELMAP_LAYER, createRelmapCanvasLayer, installSceneBoardHooks } from "./module/scene/RelmapCanvasLayer.js";
import { installSceneViewRestore } from "./module/scene/scene-view.js";
import { clearArea } from "./module/scene/scene-bars.js";
import { RELMAP_WEIGHT_SETTING } from "./module/relmap/relmap-weights.js";

/** The templates the window renders, fetched once at init rather than on the first open. */
const TEMPLATES = [
	"modules/relationship-map-pwd/templates/dialogs/relationship-map.hbs",
	"modules/relationship-map-pwd/templates/dialogs/partials/relationship-map-board.hbs",
	// The weight dial, a partial of the map window's footer and of Map tools, both of which name it by this path.
	"modules/relationship-map-pwd/templates/dialogs/partials/relationship-map-dial.hbs",
	"modules/relationship-map-pwd/templates/dialogs/person-picker.hbs",
	"modules/relationship-map-pwd/templates/dialogs/scene-tools.hbs",
];

/**
 * Open the maps: a named map where one is asked for, otherwise the board this reader was last on, and
 * in a world with no maps yet, the question of what the first one is called.
 *
 * @param {string|null} [which]  a map's id or name.
 * @returns {Promise<Application|null>}
 */
async function openMaps(which = null) {
	const landing = mapToOpen(which);
	if (landing) {
		return openRelationshipMap(landing.entry, landing.pageId ? { pageId: landing.pageId } : {});
	}
	if (!canCreateRelationshipMap()) {
		ui.notifications?.info?.(localize("RELMAP.maps.cannotCreate"));
		return null;
	}
	const made = await promptForNewRelationshipMap();
	return made ? openRelationshipMap(made) : null;
}

Hooks.once("init", () => {
	registerSettings({ onHighContrast: () => refreshOpenWindows() });
	installThemeFollower();
	// THE DIALS ARE ONE RECORD IN THIS BROWSER, pressed from any map window or from a Scene's Map tools:
	// every open window follows the last press, wherever it was made (the Scene follows on its own).
	Hooks.on("clientSettingChanged", key => {
		if (key !== `${MODULE_ID}.${RELMAP_WEIGHT_SETTING}`) return;
		for (const [, app] of openWindows()) app?.followWeights?.();
	});
	// Which browser window the reader is working in, so a dialog opened from a popped-out map opens
	// there (v14; module/utils/detached-window.js).
	trackReaderWindow();
	// And so an Escape pressed in the main window leaves the questions it asks there alone.
	guardDialogClose();

	// THE SHEET A MAP'S JOURNAL ENTRY OPENS AS: a bouncer that opens the board instead of a blank
	// prose sheet. `makeDefault: false`, because core clears every other sheet's default for the type
	// when a new default is registered, so `true` here would hijack every journal in the world.
	const JournalSheetV1 = foundry.appv1?.sheets?.JournalSheet ?? globalThis.JournalSheet;
	const RelationshipMapSheet = createRelationshipMapEntrySheetClass(JournalSheetV1);
	const sheets = foundry.applications?.apps?.DocumentSheetConfig ?? globalThis.DocumentSheetConfig;
	sheets.registerSheet(JournalEntry, MODULE_ID, RelationshipMapSheet, {
		types: ["base"],
		makeDefault: false,
		label: "RELMAP.sheetLabel",
	});
	// Every map stores this registration id in `flags.core.sheetClass`. If a rename ever splits the two,
	// those entries fall back to the generic sheet with no error anywhere, so they are checked here.
	if (RELMAP_SHEET_CLASS !== `${MODULE_ID}.${RelationshipMapSheet.name}`) {
		console.error("Relationship Map | the map sheet id does not match RELMAP_SHEET_CLASS");
	}

	const loadTemplates = foundry.applications?.handlebars?.loadTemplates ?? globalThis.loadTemplates;
	loadTemplates?.(TEMPLATES);

	installWindowRestore((entry, options) => (
		getRelationshipMap(entry?.id) ? openRelationshipMap(entry, options) : null
	));

	// The maps are taken out of the Journal sidebar, and one button put in their place.
	Hooks.on("renderDocumentDirectory", (app, element) => {
		hideRelationshipMapRows(app, element);
		addOpenMapsButton(app, element, () => openMaps());
	});

	// A MAP'S BOARD ON A SCENE: the canvas layer that draws it there and takes the map's tools, and the
	// hooks that keep it live (module/scene/). Registered with core's own layers, in the interface group
	// beside the tokens; the drawing itself goes under the tokens, in the primary group.
	CONFIG.Canvas.layers[RELMAP_LAYER] = { layerClass: createRelmapCanvasLayer(), group: "interface" };
	installSceneBoardHooks();
	// And a board's Scene put back where this reader had it zoomed and panned, after a reload; with
	// nothing saved, opened with the board centred in the room the interface leaves.
	installSceneViewRestore({
		drawn: () => globalThis.canvas?.[RELMAP_LAYER]?.drawnBox?.() ?? null,
		room: () => clearArea(),
	});
	// REDO ON THE SCENE. Core sends Ctrl+Z to the active layer and binds nothing for redo, and it matches
	// modifiers exactly, so Ctrl+Shift+Z reaches only this. The window keeps its own pair of keys.
	game.keybindings.register(MODULE_ID, "sceneRedo", {
		name: "RELMAP.scene.redoKey",
		hint: "RELMAP.scene.redoKeyHint",
		editable: [{ key: "KeyZ", modifiers: ["Control", "Shift"] }],
		onDown: () => canvas?.[RELMAP_LAYER]?.redoKey?.() ?? false,
	});
});

Hooks.once("ready", () => {
	// For macros and other modules:
	//   game.modules.get("relationship-map-pwd").api.open()            the board you were last on
	//   game.modules.get("relationship-map-pwd").api.open("The Court")  a map by name or id
	//   game.modules.get("relationship-map-pwd").api.choose()          pick a map from a list
	const api = {
		open: which => openMaps(which ?? null),
		choose: async () => {
			const chosen = await chooseRelationshipMap();
			return chosen ? openRelationshipMap(chosen) : null;
		},
	};
	const module = game.modules.get(MODULE_ID);
	if (module) module.api = api;
	// Tag chips are packed into rows by their width in the board's own font (utils/relmap-chip-measure.js).
	// Until that face has loaded they are packed by an estimate; once it has, every open map repaints.
	setChipTextMeasure(canvasChipMeasure(document, {
		onFaceLoaded: () => { for (const [, app] of openWindows()) app?.sync?.(); },
	}));
	// Each person on a map keeps a saved copy of their name and picture for when their actor is
	// deleted; a rename or new art refreshes it on every board (relmap/relmap-faces.js), and the primary
	// GM's load catches up whatever changed while no GM was on to write a hidden board.
	const warn = err => console.warn("Relationship Map | refreshing saved names on the map failed", err);
	Hooks.on("updateActor", (actor, changed, options, userId) => {
		keepSavedFacesCurrent(actor, changed, options, userId).catch(warn);
	});
	// Off the ready path: it reads every board in the world, and nothing on screen waits for it.
	setTimeout(() => sweepStaleFaces().catch(warn), 0);
	// Somebody marked dead (core's Defeated status, the skull on the token HUD), or brought back, puts the
	// Dead chip on (or takes it off) everyone standing for them on every board (relmap/relmap-dead.js);
	// the same one-writer rule as the saved faces.
	const warnDead = err => console.warn("Relationship Map | updating the Dead chip on the map failed", err);
	const followDeath = (effect, changed, userId) => {
		const actor = deathEffectActor(effect, changed);
		if (actor) keepDeadChipsCurrent(actor, userId).catch(warnDead);
	};
	Hooks.on("createActiveEffect", (effect, _options, userId) => followDeath(effect, null, userId));
	Hooks.on("deleteActiveEffect", (effect, _options, userId) => followDeath(effect, null, userId));
	Hooks.on("updateActiveEffect", (effect, changed, _options, userId) => followDeath(effect, changed, userId));
});
