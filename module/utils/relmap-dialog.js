import { FrontOnOpen } from "./front-on-open.js";
import { hostGuest, isDetaching, notifyNear, placeGuest, readerWindow, releaseHost } from "./detached-window.js";

// Minimum gap between progress re-renders. A long job reports once per document — a seeded
// world has several hundred — and each render is a full getData + template + setPosition;
// without this the job spends its wall clock on layout.
const PROGRESS_RENDER_MS = 150;

/**
 * Base class for this module's V1 windows (the map and the people chooser). It centralises the
 * two pieces of lifecycle
 * every one of them repeated:
 *
 *  • FrontOnOpen, so a dialog launched from an actor sheet stays above it (below tooltips)
 *    — applied on render, started on activateListeners, stopped on close; and
 *  • the result-dialog protocol below, for a dialog whose caller awaits its answer.
 *
 * It also offers a tiny form-value reader so each dialog's `_save` stops re-declaring the
 * same `root.querySelector(sel)?.value ?? ""`, and the throttled re-render every
 * long-running progress panel needs (see renderThrottled).
 *
 * Subclasses set their own fields AFTER `super(options)`. When a subclass overrides
 * activateListeners / close / _render to add its own behaviour, it MUST call the matching
 * `super.…` so the FrontOnOpen lifecycle still runs.
 */
// Through the namespace where this core has one: v13 and v14 warn about the bare global.
const ApplicationV1 = globalThis.foundry?.appv1?.api?.Application ?? globalThis.Application;

export class RelmapDialog extends ApplicationV1 {
	constructor(options = {}) {
		super(options);
		this._frontOnOpen = new FrontOnOpen(this);
		// Set by promise(); settled once by _resolveWith on finish, or null on cancel-close.
		// Named _resultResolve, not _resolve: a subclass is free to have a _resolve() METHOD
		// (CallUpDeepOnesDialog does), which a same-named field here would silently shadow.
		this._resultResolve = null;
		// renderThrottled bookkeeping; inert until a subclass calls it.
		this._throttledRenderAt = 0;
		this._throttledRenderTimer = null;
		// The detached browser window this one is in, while it is in one; see utils/detached-window.js.
		this._relmapHost = null;
	}

	// Throttled re-render, for a dialog fed by a per-document progress stream. A trailing
	// timer guarantees the last tick of a burst is drawn, so the panel never freezes one
	// update short of the truth — the reason this lives here rather than being re-written
	// per progress dialog, each with its own idea of whether that tick matters.

	/** Re-render at most every PROGRESS_RENDER_MS, with the final tick of a burst guaranteed. */
	renderThrottled() {
		const wait = PROGRESS_RENDER_MS - (Date.now() - this._throttledRenderAt);
		if (wait <= 0) { this.renderNow(); return; }
		if (this._throttledRenderTimer) return;
		this._throttledRenderTimer = setTimeout(() => { this._throttledRenderTimer = null; this.renderNow(); }, wait);
	}

	/** Re-render immediately, cancelling any pending throttled render. Subclasses may extend. */
	renderNow() {
		this._throttledRenderAt = Date.now();
		this._cancelThrottledRender();
		this.render(false);
	}

	_cancelThrottledRender() {
		if (this._throttledRenderTimer) { clearTimeout(this._throttledRenderTimer); this._throttledRenderTimer = null; }
	}

	// Result-dialog protocol: a caller awaits promise(); the dialog collects input and calls
	// _resolveWith(value) to settle it and close. Every exit resolves — a dialog dismissed by
	// Cancel, Escape or the X settles to null rather than leaving its caller awaiting forever.
	// A dialog nobody awaits simply never calls promise(), and these are inert.

	/** Open the dialog; resolves to the value passed to _resolveWith, or null if cancelled. */
	promise() {
		return new Promise(resolve => { this._resultResolve = resolve; this.render(true); });
	}

	/**
	 * Settle promise() with a result and close. `_resultResolve` is cleared first so close()'s
	 * own settle finds nothing and cannot re-resolve to null behind this.
	 *
	 * Settles AFTER the close, and in a `finally`, for exactly the reasons close() does: a
	 * caller queueing a follow-up dialog behind this one gets the floor rather than talking
	 * over the fade-out, and a close that throws still releases whoever was waiting. The two
	 * exits from a result dialog then have the same timing — before, the affirmative path
	 * resolved a beat earlier than Cancel did, which is the kind of difference nothing
	 * notices until something does.
	 *
	 * Async, but no caller awaits it: every call site is an event handler that fires and
	 * forgets, and the value it settles is delivered through promise().
	 */
	async _resolveWith(result) {
		const resolve = this._resultResolve;
		this._resultResolve = null;
		try { await this.close(); }
		finally { resolve?.(result); }
	}

	/**
	 * Run `fn` once, ignoring further clicks until it settles, and grey the control meanwhile.
	 *
	 * The dialogs in this system commit through several awaited document writes — a level-up
	 * adds moves and grants possessions, end-of-session walks every player character with a
	 * write apiece — and the window closes only when all of them have landed. That leaves the
	 * button live and inviting for several round trips, and a second click in the gap applies
	 * the whole thing twice.
	 *
	 * Both halves matter and had been written out separately, once each, already disagreeing:
	 * the LATCH is what actually prevents the double apply, and DISABLING the control is what
	 * tells the person their press took. A dialog that latched without disabling still looked
	 * unresponsive and invited the second click it was busy ignoring.
	 *
	 * The control is put BACK only when the work throws. On success the caller has either closed
	 * the window or re-rendered it, so the button is gone or freshly drawn either way; greying it
	 * back in between would offer a second press at the one moment the latch has just let go. A
	 * throw is the case where neither of those happened and the window is still sitting there,
	 * and leaving it dead would give a GM no way to try again but to close and reopen.
	 *
	 * @param {Event|{currentTarget?: HTMLElement}} ev  the click, for the control to grey
	 * @param {Function} fn  the work; awaited, and the latch is released in a `finally`
	 */
	async _guardBusy(ev, fn) {
		if (this._busy) return;
		this._busy = true;
		const control = ev?.currentTarget;
		if (control) control.disabled = true;
		try {
			return await fn();
		} catch (err) {
			if (control) control.disabled = false;
			throw err;
		} finally {
			this._busy = false;
		}
	}

	/** Override to true for a content-hugging window that re-fits its height each render. */
	get _autoHeight() { return false; }

	/**
	 * Override to settle content whose size the window must then take — growable notes, say.
	 *
	 * Runs after the render and BEFORE the auto-height fit, which is the whole point: content
	 * adjusted after that fit invalidates the measurement it just paid for, and a subclass that
	 * re-measured to correct itself was reflowing the entire window twice per render.
	 */
	_settleContent() {}

	/**
	 * Whether this window opens in the detached browser window the reader is working in, when they
	 * are working in one. A dialog does: it answers a press made there. A window that is somewhere
	 * to work in its own right says no, and opens in the main window as it always has.
	 */
	get _followsReader() { return true; }

	async _render(force, options) {
		// Asked BEFORE the render, while the press that opened this is still the last thing that
		// happened; and only as it opens, since a window already somewhere stays there.
		const guestIn = this.rendered || this._relmapHost || !this._followsReader ? null : readerWindow();
		await super._render(force, options);
		if (guestIn && this.rendered && !this._relmapHost) hostGuest(this, guestIn);
		this._frontOnOpen.apply();
		this._settleContent();
		// Auto-height dialogs re-fit their height after each render so the window hugs the
		// current content (AppV1 caps the result via CSS max-height).
		if (this._autoHeight) this.setPosition({ height: "auto" });
	}

	activateListeners(html) {
		super.activateListeners(html);
		this._frontOnOpen.start();
	}

	/**
	 * Placed by core in the main window, or by us in a detached one.
	 *
	 * A window that owns its detached window fills it, so there is nothing to place, and the position
	 * core holds stays the one it had in the main window: what it goes back to when it is re-attached,
	 * and what a reload reopens it at. A dialog standing in somebody else's is centred in it.
	 */
	setPosition(position = {}) {
		const host = this._relmapHost;
		if (!host) return super.setPosition?.(position);
		if (host.primary) return this.position;
		return placeGuest(this, position);
	}

	/**
	 * Not in a detached window, where there is no workspace to fold it down into, nor on its way to one
	 * (`isDetaching` says how a fold gets asked for then).
	 */
	async minimize() {
		if (this._relmapHost || isDetaching(this)) return;
		return super.minimize?.();
	}

	/** In a detached window, raising it means raising that window. */
	async maximize() {
		if (this._relmapHost) { this._relmapHost.win.focus?.(); return; }
		return super.maximize?.();
	}

	/**
	 * In a detached window, raising it means raising that window.
	 *
	 * ⚠ AND NOTHING MORE FOR THE WINDOW THAT FILLS IT. Core raises a window on every press inside it
	 * (Draggable's `pointerdown`), and a map raised over the sheet or the question it had just opened
	 * in its own browser window would bury them behind a board as big as the window, with no title bar
	 * of theirs left to reach. It stays beneath everything else there (styles: `.relmap-detached`), as
	 * core keeps a detached window's own primary ApplicationV2 (application.mjs `bringToFront`).
	 */
	bringToTop() {
		this._relmapHost?.win.focus?.();
		if (this._relmapHost?.primary) return undefined;
		return super.bringToTop?.();
	}

	/**
	 * Whether this close is core's Escape, pressed somewhere this window is not.
	 *
	 * Core's dismiss key closes every window open (client-keybindings.mjs), and it listens on the MAIN
	 * window only, so for a window in a detached one it is always a key pressed somewhere else: on the
	 * canvas, to let go of a token, with the map popped out onto the other screen precisely so it
	 * stays open beside the table. Such a window is closed by its own Close or by its browser window
	 * closing. A GUEST dialog is also put away by an Escape pressed inside it (`hostGuest` in
	 * utils/detached-window.js); a popped-out MAP is not, since the board takes Escape for its own
	 * (letting go of a drag, a bar, a half-drawn line) and nothing there closes the map on it.
	 */
	_isEscapeFromElsewhere(options) {
		return !!options?.closeKey && !!this._relmapHost;
	}

	async close(options = {}) {
		if (this._isEscapeFromElsewhere(options)) return;
		this._frontOnOpen.stop();
		this._cancelThrottledRender();
		// AT ONCE, NOT WITH CORE'S SLIDE, for a window that owns its detached window or whose detached
		// window has gone: the browser window closing is all the leaving there is to see, and a slide on
		// a page that has been shut is not something to count on finishing -- one that never did would
		// leave this window CLOSING for good. Core's close removes the element only at the end of the
		// slide, so without it the element is removed here.
		const host = this._relmapHost;
		const instant = !!host && (host.primary || host.win.closed || !!host.lost);
		const el = instant ? (this.element?.[0] ?? null) : null;
		try {
			return await super.close(instant ? { ...options, animate: false } : options);
		} finally {
			// Only once it has actually shut: core ignores a close that lands mid-render.
			if (host && this._state === this.constructor.RENDER_STATES?.CLOSED) {
				el?.remove();
				releaseHost(this);
			}
			// A close without finishing (Cancel, Escape, X) resolves an open promise() to null.
			// Settled in a finally, AFTER super.close() has run: a caller queueing a follow-up
			// dialog behind this one gets the floor rather than talking over the fade-out, and a
			// close that throws still releases whoever was waiting.
			if (this._resultResolve) { const resolve = this._resultResolve; this._resultResolve = null; resolve(null); }
		}
	}

	/**
	 * Re-render an already-open window. The guard is not optional: AppV1's `render(true)`
	 * force-renders a CLOSED application back onto the page, so a dialog dismissed while an
	 * await was in flight would pop open again on top of whatever the user moved on to.
	 *
	 * `render(true)` rather than renderNow()'s `render(false)`, because a step-based dialog
	 * re-renders to CHANGE step and has to be brought to the front with it.
	 */
	renderIfOpen() {
		if (this.rendered) this.render(true);
	}

	/**
	 * A choice the player made that could not be written down. Log it for whoever has the console
	 * open, tell the player in words they can act on, and put the window back the way the DOCUMENT
	 * says it is — which, the write having failed, is the way it was before they clicked.
	 *
	 * The redraw is the part worth sharing. A dialog that latches a choice while its write is in
	 * flight has to un-latch it on failure, and every one of them then has to remember that the
	 * screen is still showing the latched state. Callers roll their own latch back before calling
	 * this, so all that is left is to say so and repaint.
	 *
	 * `noun` names the thing that did not get recorded, in the player's vocabulary rather than the
	 * schema's ("That fate", "That undeath resolution") — the rest of the sentence is the same
	 * advice whatever failed, and writing it out per dialog only invites it to drift.
	 */
	reportWriteFailure(noun, err) {
		console.error(`Relationship Map | Could not apply this ${noun}.`, err);
		notifyNear(this, "error", `That ${noun} could not be recorded. Try it again, or ask your GM to check your permissions.`);
		this.renderIfOpen();
	}

	/**
	 * Options for a dialog that must have one window PER DOCUMENT rather than one window at all.
	 *
	 * AppV1 resolves `Application#element` as `$("#" + this.id)` whenever `_element` is unset, so
	 * two dialogs sharing the single id from defaultOptions both resolve to the FIRST one's frame:
	 * the second's `_replaceHTML` paints its content into the first's window, and the first's
	 * handlers are left bound to nodes nothing will re-render. Two PCs at Death's Door in one
	 * fight is an ordinary evening, and the longer a dialog stays open the easier it is to hit.
	 *
	 * A static rather than something the constructor does, because `this.options` is frozen after
	 * `super()` — the id has to arrive in the options object, before the base class sees it.
	 */
	static perDocumentOptions(prefix, documentId, options = {}) {
		return foundry.utils.mergeObject({ id: `${prefix}-${documentId ?? "unknown"}` }, options);
	}

	/** Read a form field's value by selector from a root element; "" when the field is absent. */
	static readValue(root, selector) {
		return root.querySelector(selector)?.value ?? "";
	}
}
