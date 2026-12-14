// src/core/mode.ts
var MODULE_ID = "beavers-mobile";
var PHONE_MAX_WIDTH = 600;
function mobileMode(setting, viewportWidth) {
  if (setting === "always") return true;
  if (setting === "never") return false;
  return viewportWidth <= PHONE_MAX_WIDTH;
}
var onMobile = () => mobileMode(game.settings.get(MODULE_ID, "device"), window.innerWidth);
var onFocus = () => mobileMode(game.settings.get(MODULE_ID, "focus"), window.innerWidth);

// src/sheet.ts
var WIDTH = 400;
var HEIGHT = 800;

function prefersReducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return false;
  }
}

// The last tab each character was left on, remembered per device, so reopening the sheet lands where you
// stopped. Stored as one JSON map of actor id to tab name; writes are debounced.
var lastTabTimer = null;
function getLastTab(actorId) {
  if (!actorId) return null;
  try {
    const map = JSON.parse(game.settings.get(MODULE_ID, "lastTab") || "{}");
    return typeof map[actorId] === "string" ? map[actorId] : null;
  } catch (e) {
    return null;
  }
}
function saveLastTab(actorId, tab) {
  if (!actorId || !tab) return;
  clearTimeout(lastTabTimer);
  lastTabTimer = setTimeout(() => {
    try {
      const map = JSON.parse(game.settings.get(MODULE_ID, "lastTab") || "{}");
      map[actorId] = tab;
      game.settings.set(MODULE_ID, "lastTab", JSON.stringify(map));
    } catch (e) {
      // A value Foundry will not hand back is not worth crashing the sheet over.
    }
  }, 400);
}
function restoreLastTab(app) {
  if (!app?.rendered) return;
  const actorId = app.actor?.id;
  if (!actorId) return;
  const saved = getLastTab(actorId);
  if (!saved || saved === app.tabGroups?.primary) return;
  // Only switch when the sheet actually offers that tab; a tab's condition may not be met (e.g. bastion).
  const nav = app.element?.querySelector("nav.tabs");
  if (!nav?.querySelector(`[data-tab="${saved}"]`)) return;
  app.changeTab(saved, "primary");
}

// C1: remember where each tab was scrolled to, per character, so switching away and back lands where you
// left off. Stored as one JSON map of actor id to { tab: scrollTop }; writes are debounced.
var scrollTimer = null;
function getScrollMap() {
  try {
    return JSON.parse(game.settings.get(MODULE_ID, "lastScroll") || "{}");
  } catch (e) {
    return {};
  }
}
function getLastScroll(actorId, tab) {
  if (!actorId || !tab) return 0;
  const entry = getScrollMap()[actorId];
  return typeof entry?.[tab] === "number" ? entry[tab] : 0;
}
function saveScroll(actorId, tab, top) {
  if (!actorId || !tab) return;
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    try {
      const map = getScrollMap();
      map[actorId] = map[actorId] || {};
      map[actorId][tab] = Math.round(top);
      game.settings.set(MODULE_ID, "lastScroll", JSON.stringify(map));
    } catch (e) {
      // A value Foundry will not hand back is not worth crashing the sheet over.
    }
  }, 400);
}
function currentTab(app) {
  return app.element?.querySelector("nav.tabs .item.active")?.dataset?.tab ?? null;
}
function attachScrollMemory(app) {
  const main = app.element?.querySelector(".sheet-body .main-content");
  if (!main || main.dataset.beaversScrollMemory) return;
  main.dataset.beaversScrollMemory = "1";
  main.addEventListener("scroll", () => {
    const tab = currentTab(app);
    if (tab) saveScroll(app.actor?.id, tab, main.scrollTop);
  }, { passive: true });
}
function restoreScroll(app) {
  const main = app.element?.querySelector(".sheet-body .main-content");
  const tab = currentTab(app);
  if (!main || !tab) return;
  const top = getLastScroll(app.actor?.id, tab);
  if (top > 0) main.scrollTop = top;
}

function scrollActiveTabIntoView(app) {
  const nav = app.element?.querySelector("nav.tabs");
  if (!nav) return;
  const active = nav.querySelector(".item.active");
  if (!active) return;
  const navBox = nav.getBoundingClientRect();
  const activeBox = active.getBoundingClientRect();
  if (activeBox.left < navBox.left || activeBox.right > navBox.right) {
    active.scrollIntoView({ block: "nearest", inline: "center" });
  }
}

var QUICK_SCROLL_THRESHOLD = 200;
var SWIPE_MIN_DISTANCE = 60;
var HP_HOLD_MS = 500;
var HP_HOLD_MULTIPLIER = 5;

function actorHp(actor) {
  const hp = actor?.system?.attributes?.hp;
  if (!hp) return null;
  const death = actor.system?.attributes?.death ?? {};
  return {
    value: Number(hp.value) || 0,
    max: Number(hp.max) || 0,
    success: Number(death.success) || 0,
    failure: Number(death.failure) || 0
  };
}

function isDying(hp) {
  return !!hp && (hp.value <= 0 || hp.success > 0 || hp.failure > 0);
}

// B1: color the HP readout and the card's HP field by state, so a glance says how hurt the character is.
function hpState(hp) {
  if (!hp || !hp.max) return null;
  if (isDying(hp) || hp.value <= 0) return "critical";
  const ratio = hp.value / hp.max;
  if (ratio > 0.5) return "healthy";
  if (ratio >= 0.25) return "wounded";
  return "critical";
}

function applyHpState(app, flash) {
  const element = app?.element;
  if (!element) return;
  const hp = actorHp(app.actor);
  const state = hpState(hp);
  if (state) element.dataset.beaversHp = state;
  else delete element.dataset.beaversHp;
  const readout = element.querySelector(".beavers-quick-hp-value");
  if (readout && hp) readout.textContent = `${hp.value}/${hp.max}`;
  if (flash && hp) {
    const last = element.dataset.beaversLastHp;
    if (last !== undefined && last !== String(hp.value)) flashHp(app);
  }
  if (hp) element.dataset.beaversLastHp = String(hp.value);
}

// B4: pulse the HP readout and the card's HP field when the value changes, so a hit or heal is felt.
function flashHp(app) {
  const element = app?.element;
  if (!element || prefersReducedMotion()) return;
  const targets = [
    element.querySelector(".beavers-quick-hp-value"),
    element.querySelector('[name="system.attributes.hp.value"]')
  ].filter(Boolean);
  for (const el of targets) {
    el.classList.remove("beavers-hp-flash");
    void el.offsetWidth;
    el.classList.add("beavers-hp-flash");
  }
}

var hpQueue = Promise.resolve();
function adjustHp(app, delta) {
  hpQueue = hpQueue
    .then(() => {
      const hp = actorHp(app?.actor);
      if (!hp || !hp.max) return;
      const next = Math.max(0, Math.min(hp.max, hp.value + delta));
      if (next === hp.value) return;
      const readout = app.element?.querySelector(".beavers-quick-hp-value");
      if (readout) readout.textContent = `${next}/${hp.max}`;
      if (app.element) app.element.dataset.beaversLastHp = String(next);
      flashHp(app);
      return app.submit({ updateData: { "system.attributes.hp.value": next } });
    })
    .catch(() => {});
}

function wireHpHold(button, app) {
  let timer = null;
  button.addEventListener("pointerdown", () => {
    button._beaversHeld = false;
    timer = setTimeout(() => {
      button._beaversHeld = true;
      adjustHp(app, (Number(button.dataset.delta) || 0) * HP_HOLD_MULTIPLIER);
    }, HP_HOLD_MS);
  });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(type, () => clearTimeout(timer));
  }
}

function injectQuickActions(app) {
  const main = app.element?.querySelector(".sheet-body .main-content");
  if (!main || !app.actor || main.querySelector(":scope > .beavers-mobile-quick")) return;
  const hp = actorHp(app.actor);
  const strip = document.createElement("div");
  strip.className = "beavers-mobile-quick";
  const hpGroup = document.createElement("div");
  hpGroup.className = "beavers-quick-group";
  const minus = document.createElement("button");
  minus.type = "button";
  minus.className = "beavers-quick-btn";
  minus.dataset.action = "beavers-hp";
  minus.dataset.delta = "-1";
  minus.innerHTML = '<i class="fas fa-minus"></i>';
  minus.title = game.i18n.localize("BEAVERS_MOBILE.quick.hpDown");
  minus.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.quick.hpDown"));
  const readout = document.createElement("span");
  readout.className = "beavers-quick-hp-value";
  readout.textContent = hp ? `${hp.value}/${hp.max}` : "";
  const plus = document.createElement("button");
  plus.type = "button";
  plus.className = "beavers-quick-btn";
  plus.dataset.action = "beavers-hp";
  plus.dataset.delta = "1";
  plus.innerHTML = '<i class="fas fa-plus"></i>';
  plus.title = game.i18n.localize("BEAVERS_MOBILE.quick.hpUp");
  plus.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.quick.hpUp"));
  hpGroup.append(minus, readout, plus);
  wireHpHold(minus, app);
  wireHpHold(plus, app);
  const rollGroup = document.createElement("div");
  rollGroup.className = "beavers-quick-group";
  const initiative = document.createElement("button");
  initiative.type = "button";
  initiative.className = "beavers-quick-btn rollable";
  initiative.dataset.action = "roll";
  initiative.dataset.type = "initiative";
  initiative.innerHTML = '<i class="fas fa-bolt"></i>';
  initiative.title = game.i18n.localize("BEAVERS_MOBILE.quick.initiative");
  initiative.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.quick.initiative"));
  rollGroup.append(initiative);
  if (isDying(hp)) {
    const death = document.createElement("button");
    death.type = "button";
    death.className = "beavers-quick-btn rollable";
    death.dataset.action = "roll";
    death.dataset.type = "deathSave";
    death.innerHTML = '<i class="fas fa-skull"></i>';
    death.title = game.i18n.localize("BEAVERS_MOBILE.quick.deathSave");
    death.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.quick.deathSave"));
    rollGroup.append(death);
  }
  strip.append(hpGroup, rollGroup);
  strip.addEventListener("click", (event) => {
    const button = event.target?.closest?.("button[data-action='beavers-hp']");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    if (button._beaversHeld) {
      button._beaversHeld = false;
      return;
    }
    adjustHp(app, Number(button.dataset.delta) || 0);
  });
  const sidebar = main.querySelector(":scope > .sidebar");
  if (sidebar?.after) sidebar.after(strip);
  else main.prepend(strip);
}

function attachScrollTop(app) {
  const content = app.element?.querySelector(".window-content");
  const main = app.element?.querySelector(".sheet-body .main-content");
  if (!content || !main || content.querySelector(":scope > .beavers-mobile-scroll-top")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "beavers-mobile-scroll-top";
  button.hidden = true;
  button.innerHTML = '<i class="fas fa-angle-up"></i>';
  button.title = game.i18n.localize("BEAVERS_MOBILE.scroll.up");
  button.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.scroll.up"));
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    main.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });
  content.appendChild(button);
  if (!main.dataset.beaversScrollTop) {
    main.dataset.beaversScrollTop = "1";
    main.addEventListener("scroll", () => {
      button.hidden = main.scrollTop <= QUICK_SCROLL_THRESHOLD;
    }, { passive: true });
  }
}

function insideHorizontalScroller(target, root) {
  let node = target;
  while (node && node !== root) {
    if (node.nodeType === 1) {
      const overflowX = window.getComputedStyle(node).overflowX;
      if ((overflowX === "auto" || overflowX === "scroll" || overflowX === "overlay") &&
          node.scrollWidth > node.clientWidth + 4) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

function changeTabRelative(app, direction) {
  const nav = app.element?.querySelector("nav.tabs");
  if (!nav) return;
  const items = Array.from(nav.querySelectorAll(":scope > .item"));
  if (items.length < 2) return;
  const index = items.findIndex((item) => item.classList.contains("active"));
  if (index < 0) return;
  const next = items[index + direction];
  if (!next) return;
  const tab = next.dataset.tab;
  if (!tab) return;
  app.changeTab(tab, "primary");
}

function attachSwipe(app) {
  const main = app.element?.querySelector(".sheet-body .main-content");
  if (!main || main.dataset.beaversSwipe) return;
  main.dataset.beaversSwipe = "1";
  let startX = 0;
  let startY = 0;
  let startTarget = null;
  let inScroller = false;
  main.addEventListener("touchstart", (event) => {
    const touch = event.touches?.[0];
    if (!touch) return;
    startX = touch.clientX;
    startY = touch.clientY;
    startTarget = event.target;
    inScroller = insideHorizontalScroller(startTarget, main);
  }, { passive: true });
  main.addEventListener("touchend", (event) => {
    const touch = event.changedTouches?.[0];
    if (!touch || inScroller) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) < SWIPE_MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (startTarget?.closest?.("input, textarea, select, button, a, [contenteditable], .unbutton")) return;
    changeTabRelative(app, dx < 0 ? 1 : -1);
  }, { passive: true });
}

function createMobileSheet(Base) {
  return class MobileCharacterSheet extends Base {
    static DEFAULT_OPTIONS = {
      classes: ["beavers-mobile"],
      position: { width: WIDTH, height: HEIGHT },
      // A double tap on the header would minimize the sheet
      window: { resizable: false, minimizable: false }
    };
    constructor(options = {}) {
      super({ ...options, position: { width: WIDTH, height: HEIGHT, ...options.position } });
    }
    /** dnd5e stores the sheet's size per user, not per device: the phone's size must not become the desktop's. */
    _saveSheetPosition() {
    }
    /** Remember the tab the character was left on, and the scroll position of each tab. dnd5e's own changeTab runs in the middle, through super. */
    changeTab(tab, group, options) {
      const main = this.element?.querySelector(".sheet-body .main-content");
      const from = this.element?.querySelector("nav.tabs .item.active")?.dataset?.tab;
      if (group === "primary" && main && from && from !== tab) saveScroll(this.actor?.id, from, main.scrollTop);
      super.changeTab(tab, group, options);
      if (group === "primary") {
        saveLastTab(this.actor?.id, tab);
        restoreScroll(this);
      }
    }
    async _onFirstRender(context, options) {
      await super._onFirstRender(context, options);
      const scores = this.element.querySelector(".ability-scores");
      const tabs = this.element.querySelector(".main-content > .tab-body");
      if (scores && tabs) tabs.before(scores);
    }
  };
}

// src/picker.ts
var PICKER_ELEMENT_ID = "beavers-mobile-picker";
var pickerOpener = null;

function getPinnedActorId() {
  try {
    return String(game.settings.get(MODULE_ID, "selectedActorId") ?? "");
  } catch (e) {
    return "";
  }
}

function getPinnedActor() {
  const id = getPinnedActorId();
  if (!id) return null;
  const actor = game.actors?.get?.(id) ?? null;
  if (!actor) {
    game.settings.set(MODULE_ID, "selectedActorId", "");
    return null;
  }
  return actor;
}

function assignedActor() {
  return getPinnedActor() ?? game.user?.character ?? null;
}

function pickableActors() {
  const actors = game.actors?.contents ?? [...(game.actors?.values?.() ?? [])];
  const pinnedId = getPinnedActorId();
  const userCharacterId = game.user?.character?.id ?? null;
  const isGm = !!game.user?.isGM;
  const rank = (actor) => {
    if (actor.id === pinnedId) return 0;
    if (actor.id === userCharacterId) return 1;
    if (actor.type === "npc") return 3;
    return 2;
  };
  return Array.from(actors ?? [])
    .filter((a) => a?.type === "character" || (isGm && a?.type === "npc"))
    .sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      return (a.name ?? "").localeCompare(b.name ?? "");
    });
}

function clearPinnedActor() {
  game.settings.set(MODULE_ID, "selectedActorId", "");
}

function pickerFocusables(panel) {
  return Array.from(panel.querySelectorAll(
    "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])"
  ));
}
function onPickerKeydown(event) {
  if (event.key === "Escape") {
    closePicker();
    return;
  }
  if (event.key !== "Tab") return;
  const panel = document.getElementById(PICKER_ELEMENT_ID)?.querySelector(".beavers-mobile-picker-panel");
  if (!panel) return;
  const focusable = pickerFocusables(panel);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !panel.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

function buildPicker() {
  const existing = document.getElementById(PICKER_ELEMENT_ID);
  if (existing) return existing;
  const picker = document.createElement("div");
  picker.id = PICKER_ELEMENT_ID;
  picker.className = "beavers-mobile-picker";
  picker.hidden = true;
  picker.setAttribute("role", "dialog");
  picker.setAttribute("aria-modal", "true");
  picker.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.picker.title"));
  const panel = document.createElement("div");
  panel.className = "beavers-mobile-picker-panel";
  const header = document.createElement("div");
  header.className = "beavers-mobile-picker-header";
  const title = document.createElement("span");
  title.className = "beavers-mobile-picker-title";
  title.textContent = game.i18n.localize("BEAVERS_MOBILE.picker.title");
  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "beavers-mobile-picker-close";
  closeButton.dataset.action = "close";
  closeButton.innerHTML = '<i class="fas fa-times"></i>';
  closeButton.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.picker.close"));
  header.append(title, closeButton);
  const search = document.createElement("input");
  search.type = "search";
  search.className = "beavers-mobile-picker-search";
  search.placeholder = game.i18n.localize("BEAVERS_MOBILE.picker.search");
  search.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.picker.search"));
  search.addEventListener("input", () => renderPickerList(picker, search.value));
  const list = document.createElement("div");
  list.className = "beavers-mobile-picker-list";
  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.className = "beavers-mobile-picker-clear";
  clearButton.dataset.action = "clear";
  clearButton.textContent = game.i18n.localize("BEAVERS_MOBILE.picker.useAssigned");
  panel.append(header, search, list, clearButton);
  picker.appendChild(panel);
  picker.addEventListener("click", (event) => {
    const item = event.target?.closest?.(".beavers-mobile-picker-item");
    if (item) {
      openActorSheet(item.dataset.id);
      return;
    }
    const actionButton = event.target?.closest?.("[data-action]");
    if (actionButton) {
      event.preventDefault();
      event.stopPropagation();
      if (actionButton.dataset.action === "close") closePicker();
      else if (actionButton.dataset.action === "clear") clearAndUseUserAssigned();
      return;
    }
    if (event.target === picker) closePicker();
  });
  document.body.appendChild(picker);
  return picker;
}

function renderPickerList(picker, query) {
  const list = picker.querySelector(".beavers-mobile-picker-list");
  list.innerHTML = "";
  const needle = String(query ?? "").trim().toLowerCase();
  const actors = pickableActors().filter((a) => !needle || (a.name ?? "").toLowerCase().includes(needle));
  if (!actors.length) {
    const empty = document.createElement("p");
    empty.className = "beavers-mobile-picker-empty";
    empty.textContent = needle
      ? game.i18n.localize("BEAVERS_MOBILE.picker.noMatches")
      : game.i18n.localize("BEAVERS_MOBILE.picker.empty");
    list.appendChild(empty);
    return;
  }
  for (const actor of actors) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "beavers-mobile-picker-item";
    button.dataset.id = actor.id;
    const icon = document.createElement(actor.img ? "img" : "span");
    if (actor.img) {
      icon.src = actor.img;
      icon.alt = actor.name ?? "";
      icon.loading = "lazy";
    } else {
      icon.className = "beavers-mobile-picker-item-icon";
      icon.innerHTML = '<i class="fas fa-user"></i>';
    }
    const text = document.createElement("span");
    text.className = "beavers-mobile-picker-item-text";
    const name = document.createElement("span");
    name.className = "beavers-mobile-picker-item-name";
    name.textContent = actor.name ?? "";
    const meta = document.createElement("span");
    meta.className = "beavers-mobile-picker-item-meta";
    const parts = [];
    const level = actor.system?.details?.level;
    if (level) parts.push(`${game.i18n.localize("BEAVERS_MOBILE.picker.level")} ${level}`);
    const hp = actor.system?.attributes?.hp;
    if (hp && Number(hp.max) > 0) parts.push(`${Number(hp.value) || 0}/${Number(hp.max)}`);
    meta.textContent = parts.join(" · ");
    meta.hidden = parts.length === 0;
    text.append(name, meta);
    button.append(icon, text);
    if (actor.type === "npc") {
      const badge = document.createElement("span");
      badge.className = "beavers-mobile-picker-item-badge";
      badge.textContent = game.i18n.localize("BEAVERS_MOBILE.picker.npc");
      button.append(badge);
    }
    list.appendChild(button);
  }
  const clearButton = picker.querySelector(".beavers-mobile-picker-clear");
  const pinned = getPinnedActorId();
  clearButton.hidden = !pinned;
}

function openPicker() {
  const picker = buildPicker();
  const search = picker.querySelector(".beavers-mobile-picker-search");
  if (search) search.value = "";
  renderPickerList(picker);
  pickerOpener = document.activeElement;
  picker.hidden = false;
  document.addEventListener("keydown", onPickerKeydown);
  const target = picker.querySelector(".beavers-mobile-picker-item") || search;
  if (target) target.focus();
}

function closePicker() {
  const picker = document.getElementById(PICKER_ELEMENT_ID);
  if (!picker) return;
  picker.hidden = true;
  document.removeEventListener("keydown", onPickerKeydown);
  if (pickerOpener && pickerOpener.isConnected) pickerOpener.focus();
  pickerOpener = null;
}

function openActorSheet(id) {
  const actor = id ? game.actors?.get?.(id) : null;
  if (!actor) {
    closePicker();
    return;
  }
  const oldActor = assignedActor();
  if (oldActor && oldActor.id === actor.id) {
    closePicker();
    actor.sheet?.render({ force: true });
    return;
  }
  game.settings.set(MODULE_ID, "selectedActorId", actor.id);
  closePicker();
  oldActor?.sheet?.close?.();
  actor.sheet?.render({ force: true });
  syncBar();
}

function clearAndUseUserAssigned() {
  clearPinnedActor();
  const actor = assignedActor();
  if (!actor) {
    openPicker();
    return;
  }
  closePicker();
  actor.sheet?.render({ force: true });
  syncBar();
}

// src/bar.ts
var BAR_ELEMENT_ID = "beavers-mobile-bar";
var resizeTimer = null;

function sheetIsOpen() {
  return !!assignedActor()?.sheet?.rendered;
}

function openAssignedSheet() {
  const actor = assignedActor();
  if (!actor) {
    openPicker();
    return;
  }
  actor.sheet?.render({ force: true });
}

function closeAssignedSheet() {
  assignedActor()?.sheet?.close();
}

function setCanvasPaused(paused) {
  try {
    const ticker = canvas?.app?.ticker;
    if (!ticker) return;
    if (paused) ticker.stop();
    else ticker.start();
  } catch (e) {
    void e;
  }
}

function syncTextSize() {
  const size = game.settings.get(MODULE_ID, "textSize");
  document.body.classList.toggle("beavers-mobile-text-small", size === "small");
  document.body.classList.toggle("beavers-mobile-text-large", size === "large");
}

function applyFocus() {
  const focus = onFocus();
  document.body.classList.toggle("beavers-mobile-focus", focus);
  setCanvasPaused(focus);
}

// Keep the screen awake while the phone is at the table: a phone sheet or focus mode. The browser drops
// the lock when the tab is hidden, so it is re-requested when the tab comes back.
var wakeLockSentinel = null;
async function requestWakeLock() {
  if (!("wakeLock" in navigator) || wakeLockSentinel) return;
  if (!(onMobile() || onFocus())) return;
  try {
    wakeLockSentinel = await navigator.wakeLock.request("screen");
    wakeLockSentinel.addEventListener("release", () => {
      wakeLockSentinel = null;
    });
  } catch (e) {
    // Battery saver, or the lock is already held: nothing to do.
  }
}
function releaseWakeLock() {
  if (!wakeLockSentinel) return;
  wakeLockSentinel.release().catch(() => {});
  wakeLockSentinel = null;
}
function syncWakeLock() {
  if (onMobile() || onFocus()) requestWakeLock();
  else releaseWakeLock();
}

// The floating bar auto-hides while the sheet is open, so it never sits on top of the ficha during play.
// It collapses to a small handle; tapping the handle brings the buttons back and restarts the timer.
var AUTO_HIDE_MS = 4000;
var barCollapsed = false;
var autoHideTimer = null;
function updateBarCollapsed() {
  const bar = document.getElementById(BAR_ELEMENT_ID);
  if (bar) bar.classList.toggle("collapsed", barCollapsed);
}
function clearAutoHide() {
  clearTimeout(autoHideTimer);
  autoHideTimer = null;
}
function scheduleAutoHide() {
  clearAutoHide();
  if (barCollapsed) return;
  if (!sheetIsOpen()) return;
  if (!(onMobile() || onFocus())) return;
  autoHideTimer = setTimeout(() => {
    barCollapsed = true;
    updateBarCollapsed();
  }, AUTO_HIDE_MS);
}
function showBar() {
  barCollapsed = false;
  updateBarCollapsed();
  scheduleAutoHide();
}

function buildBar() {
  const existing = document.getElementById(BAR_ELEMENT_ID);
  if (existing) return existing;
  const bar = document.createElement("div");
  bar.id = BAR_ELEMENT_ID;
  bar.className = "beavers-mobile-bar";
  bar.hidden = true;
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.bar.label"));
  const sheetButton = document.createElement("button");
  sheetButton.type = "button";
  sheetButton.dataset.action = "sheet";
  const focusButton = document.createElement("button");
  focusButton.type = "button";
  focusButton.dataset.action = "focus";
  const pickerButton = document.createElement("button");
  pickerButton.type = "button";
  pickerButton.dataset.action = "picker";
  const handleButton = document.createElement("button");
  handleButton.type = "button";
  handleButton.className = "beavers-mobile-bar-handle";
  handleButton.innerHTML = '<i class="fas fa-chevron-left"></i>';
  handleButton.title = game.i18n.localize("BEAVERS_MOBILE.bar.showControls");
  handleButton.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.bar.showControls"));
  bar.append(sheetButton, focusButton, pickerButton, handleButton);
  bar.addEventListener("click", (event) => {
    if (event.target?.closest?.(".beavers-mobile-bar-handle")) {
      event.preventDefault();
      event.stopPropagation();
      showBar();
      return;
    }
    const button = event.target?.closest?.("button[data-action]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    if (button.dataset.action === "sheet") toggleSheet();
    else if (button.dataset.action === "focus") toggleFocus();
    else if (button.dataset.action === "picker") openPicker();
  });
  document.body.appendChild(bar);
  return bar;
}

function syncBar() {
  const bar = buildBar();
  const visible = onMobile() || onFocus();
  bar.hidden = !visible;
  if (!visible) { clearAutoHide(); return; }
  const sheetOpen = sheetIsOpen();
  const focus = onFocus();
  const sheetButton = bar.querySelector('button[data-action="sheet"]');
  sheetButton.setAttribute("aria-pressed", String(sheetOpen));
  sheetButton.title = game.i18n.localize(sheetOpen ? "BEAVERS_MOBILE.bar.closeSheet" : "BEAVERS_MOBILE.bar.openSheet");
  sheetButton.innerHTML = `<i class="fas fa-user"></i><span>${game.i18n.localize("BEAVERS_MOBILE.bar.sheet")}</span>`;
  const focusButton = bar.querySelector('button[data-action="focus"]');
  focusButton.setAttribute("aria-pressed", String(focus));
  focusButton.title = game.i18n.localize(focus ? "BEAVERS_MOBILE.bar.focusOff" : "BEAVERS_MOBILE.bar.focusOn");
  focusButton.innerHTML = `<i class="fas ${focus ? "fa-eye-slash" : "fa-eye"}"></i><span>${game.i18n.localize("BEAVERS_MOBILE.bar.focus")}</span>`;
  const pickerButton = bar.querySelector('button[data-action="picker"]');
  pickerButton.title = game.i18n.localize("BEAVERS_MOBILE.bar.changeCharacter");
  pickerButton.setAttribute("aria-label", game.i18n.localize("BEAVERS_MOBILE.bar.changeCharacter"));
  pickerButton.innerHTML = `<i class="fas fa-users"></i><span>${game.i18n.localize("BEAVERS_MOBILE.bar.changeCharacter")}</span>`;
  // Auto-hide: with the sheet closed the bar stays put; with it open it collapses to the handle after
  // a short idle stretch, so it never covers the ficha during play.
  if (!sheetOpen) {
    if (barCollapsed) { barCollapsed = false; updateBarCollapsed(); }
    clearAutoHide();
  } else if (barCollapsed) {
    clearAutoHide();
  } else {
    scheduleAutoHide();
  }
}

function toggleSheet() {
  if (sheetIsOpen()) closeAssignedSheet();
  else openAssignedSheet();
}

function toggleFocus() {
  const on = onFocus();
  const turningOn = !on;
  game.settings.set(MODULE_ID, "focus", on ? "never" : "always");
  applyFocus();
  if (turningOn) {
    // Focus on: the sheet is all that matters, so open it on top of everything.
    closeAssignedSheet();
    openAssignedSheet();
  }
  syncWakeLock();
  syncBar();
}

function onResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { applyFocus(); syncBar(); }, 200);
}

// Coming back to the tab: re-apply focus, the bar and the wake lock, and reopen the sheet if it was
// open when the tab went away.
var sheetOpenWhenHidden = false;
function onVisibilityChange() {
  if (document.hidden) {
    sheetOpenWhenHidden = sheetIsOpen();
    return;
  }
  applyFocus();
  syncBar();
  syncWakeLock();
  if (sheetOpenWhenHidden && (onMobile() || onFocus())) {
    const actor = assignedActor();
    if (actor && !actor.sheet?.rendered) actor.sheet?.render({ force: true });
  }
}

// src/notifications.ts
// Foundry nags about the minimum screen resolution on every load and every resize; on a phone that is
// every session. The warning reaches this patch as its localization key (Foundry localizes it downstream),
// so match the key itself — that is language-independent — and fall back to the numbers (the 1024 minimum
// with the 700/768 height) for resolved text. Swallow it only while the mobile sheet is in play; every other
// notification passes through with all of its arguments intact.
function notificationText(message) {
  if (message == null) return "";
  if (typeof message === "string") return message;
  if (message instanceof Error) return message.message ?? "";
  if (typeof message.message === "string") return message.message;
  try {
    return String(message);
  } catch (e) {
    return "";
  }
}
function isResolutionWarning(message) {
  const text = notificationText(message);
  if (/ERROR\.Resolution\.Scale/i.test(text)) return true;
  return /\b1024\b/.test(text) && /\b(700|768)\b/.test(text);
}
function patchNotifications() {
  const notifications = ui?.notifications;
  if (!notifications || notifications._beaversPatched) return;
  notifications._beaversPatched = true;
  const original = notifications.notify.bind(notifications);
  // Forward every argument untouched: notify takes (message, type, options) and the arity varies across
  // Foundry versions, so dropping any of them would strip localization and the other options.
  notifications.notify = function(...args) {
    if (onMobile() && isResolutionWarning(args[0])) return;
    return original(...args);
  };
}

// src/main.ts
function onRenderSheetV2(app) {
  syncBar();
  if (app?.element?.classList?.contains("beavers-mobile")) {
    injectQuickActions(app);
    attachScrollTop(app);
    attachSwipe(app);
    attachScrollMemory(app);
    applyHpState(app, true);
    restoreScroll(app);
    scrollActiveTabIntoView(app);
    setTimeout(() => restoreLastTab(app), 0);
  }
}
function patchSheetClass(MobileSheet) {
  const proto = CONFIG.Actor.documentClass.prototype;
  const original = proto._getSheetClass;
  proto._getSheetClass = function() {
    if (this.type === "character" && (onMobile() || onFocus())) return MobileSheet;
    return original.call(this);
  };
}
Hooks.once("init", () => {
  const Base = globalThis.dnd5e?.applications?.actor?.CharacterActorSheet;
  if (!Base) return console.warn(`${MODULE_ID} | no dnd5e character sheet found, the mobile sheet is not available`);
  game.settings.register(MODULE_ID, "device", {
    name: "BEAVERS_MOBILE.device.name",
    hint: "BEAVERS_MOBILE.device.hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      auto: "BEAVERS_MOBILE.device.auto",
      always: "BEAVERS_MOBILE.device.always",
      never: "BEAVERS_MOBILE.device.never"
    },
    default: "auto",
    requiresReload: true
  });
  game.settings.register(MODULE_ID, "focus", {
    name: "BEAVERS_MOBILE.focus.name",
    hint: "BEAVERS_MOBILE.focus.hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      auto: "BEAVERS_MOBILE.focus.auto",
      always: "BEAVERS_MOBILE.focus.always",
      never: "BEAVERS_MOBILE.focus.never"
    },
    default: "auto",
    onChange: () => { applyFocus(); syncBar(); }
  });
  game.settings.register(MODULE_ID, "textSize", {
    name: "BEAVERS_MOBILE.textSize.name",
    hint: "BEAVERS_MOBILE.textSize.hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      small: "BEAVERS_MOBILE.textSize.small",
      normal: "BEAVERS_MOBILE.textSize.normal",
      large: "BEAVERS_MOBILE.textSize.large"
    },
    default: "normal",
    onChange: () => syncTextSize()
  });
  game.settings.register(MODULE_ID, "selectedActorId", {
    name: "BEAVERS_MOBILE.sheet",
    scope: "client",
    config: false,
    type: String,
    default: ""
  });
  game.settings.register(MODULE_ID, "lastTab", {
    name: "BEAVERS_MOBILE.sheet",
    scope: "client",
    config: false,
    type: String,
    default: "{}"
  });
  game.settings.register(MODULE_ID, "lastScroll", {
    name: "BEAVERS_MOBILE.sheet",
    scope: "client",
    config: false,
    type: String,
    default: "{}"
  });
  const MobileSheet = createMobileSheet(Base);
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, MODULE_ID, MobileSheet, {
    types: ["character"],
    makeDefault: false,
    label: "BEAVERS_MOBILE.sheet"
  });
  patchSheetClass(MobileSheet);
  buildBar();
  buildPicker();
  patchNotifications();
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibilityChange);
  Hooks.on("renderActorSheet", syncBar);
  Hooks.on("renderActorSheetV2", onRenderSheetV2);
  Hooks.on("closeActorSheet", syncBar);
  Hooks.on("closeActorSheetV2", syncBar);
  Hooks.once("ready", () => {
    patchNotifications();
    syncTextSize();
    applyFocus();
    syncBar();
    syncWakeLock();
    if (onMobile() || onFocus()) {
      const actor = assignedActor();
      if (actor) actor.sheet?.render({ force: true });
      else openPicker();
    }
  });
});
