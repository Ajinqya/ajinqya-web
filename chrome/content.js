// The build wraps this script and the shared URL parser in one private scope.
if (!globalThis.workbenchInstalled) {
  globalThis.workbenchInstalled = true;
  const host = document.createElement("div");
  host.popover = "manual";
  host.style.cssText =
    "all:initial!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;border:0!important;padding:0!important;overflow:visible!important;pointer-events:none!important;z-index:2147483647!important";
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = "__WORKBENCH_CSS__";
  let font;
  function elevate() {
    if (!host.isConnected) document.documentElement.append(host);
    if (!host.matches(":popover-open")) host.showPopover();
    if (!font) {
      font = new FontFace("Workbench Capture", "url(data:font/woff2;base64,__WORKBENCH_FONT__)", {
        weight: "300 900",
      });
      document.fonts.add(font);
      void font.load().catch(() => {});
    }
  }
  function button(parent, label, id) {
    const el = document.createElement("button");
    el.textContent = label;
    el.id = id;
    parent.append(el);
    return el;
  }
  root.append(style);
  const save = button(root, "Save", "save");
  save.title = "Save to Workbench";
  const panel = document.createElement("aside");
  const note = document.createElement("textarea");
  note.placeholder = "What did you like? Type or dictate";
  note.rows = 2;
  note.setAttribute("aria-label", "Add a thought");
  const row = document.createElement("section");
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  row.append(status);

  const taste = button(row, "#taste", "taste");
  const undo = button(row, "Undo", "undo");
  const done = button(row, "Done", "done");
  const close = button(row, "×", "close");
  close.setAttribute("aria-label", "Dismiss");
  panel.append(note, row);
  root.append(panel);
  note.hidden = panel.hidden = save.hidden = true;
  let site,
    target,
    current,
    timer,
    busy = false;
  const saved = new Map();

  function candidate(el) {
    let card, link, player;
    if (site === "X") {
      card = el.closest('article[data-testid="tweet"],article[role="article"]');
      link =
        card?.querySelector("time")?.closest("a") ?? card?.querySelector('a[href*="/status/"]');
      if (!card) card = link = el.closest('a[href*="/status/"]');
    } else if (site === "Pinterest") {
      card = el.closest(
        '[data-test-id="pin"],[data-test-id="pinWrapper"],[data-test-id="pinrep"],[data-test-id="board-card"]',
      );
      link =
        el.closest('a[href*="/pin/"]') ??
        card?.querySelector('a[href*="/pin/"]') ??
        card?.querySelector("a[href]");
      card ??=
        link ??
        el.closest('[data-test-id="closeup-image"],[data-test-id="visual-content-container"]');
    } else {
      player = el.closest("#movie_player,.html5-video-player");
      if (player?.closest("ytd-reel-video-renderer:not([is-active])")) return;
      card =
        player ??
        el.closest(
          "ytd-rich-item-renderer,ytd-compact-video-renderer,ytd-video-renderer,yt-lockup-view-model,ytd-grid-video-renderer,ytm-shorts-lockup-view-model,ytd-reel-item-renderer",
        );
      const selector = 'a[href*="/watch?"],a[href*="/shorts/"],a[href*="/live/"]';
      link = el.closest(selector) ?? card?.querySelector(selector);
      card ??= link;
    }
    if (!card) return;
    const ref = browserReference(link?.href ?? (site === "X" ? "" : location.href));
    if (ref?.source === site) return { card, ref, player };
  }

  function render() {
    if (!target?.card.isConnected || busy || (!note.hidden && note.value !== current?.note)) {
      save.hidden = true;
      return;
    }
    const box = target.card.getBoundingClientRect();
    save.hidden = box.bottom < 55 || box.top > innerHeight - 50 || box.width < 76;
    if (save.hidden) return;
    elevate();
    const exists = saved.has(target.ref.url);
    save.dataset.saved = String(exists);
    save.textContent = exists ? "Saved" : "Save";
    save.setAttribute("aria-label", exists ? "Edit Workbench save" : "Save to Workbench");
    const x = site === "X" ? box.right - save.offsetWidth - 14 : box.left + 10;
    save.style.left = Math.max(4, Math.min(innerWidth - save.offsetWidth - 4, x)) + "px";
    save.style.top =
      Math.min(
        box.bottom - 42,
        Math.max(8, box.top + (site === "Pinterest" ? 68 : site === "X" ? 46 : 10)),
      ) + "px";
  }
  function hover(event) {
    if (event.target === host || !(event.target instanceof Element)) return;
    const next = site && candidate(event.target);
    // Pinterest can mount a separate board picker over the Pin on pointer entry.
    // Crossing its overlay must not detach the control under the pointer.
    if (
      !next &&
      site === "Pinterest" &&
      target?.card.isConnected &&
      event.type.startsWith("pointer")
    ) {
      const box = target.card.getBoundingClientRect();
      if (
        event.clientX >= box.left &&
        event.clientX < box.right &&
        event.clientY >= box.top &&
        event.clientY < box.bottom
      )
        return;
    }
    target = next;
    render();
  }
  function dismiss() {
    clearTimeout(timer);
    panel.hidden = note.hidden = true;
    current = undefined;
    note.value = "";
    render();
  }
  function show(text, item, editing = false) {
    clearTimeout(timer);
    current = item;
    elevate();
    panel.hidden = false;
    status.textContent = text;
    note.hidden = done.hidden = undo.hidden = !item;
    if (item && !editing) note.value = item.note;
    taste.hidden = !item;
    taste.setAttribute("aria-pressed", String(!!item?.tagged));

    close.hidden = busy;
    render();
    if (!editing && !busy) timer = setTimeout(dismiss, item ? 8000 : 3500);
  }
  async function send(action, item, draft = "", tagged = false) {
    if (busy) return;
    busy = true;
    const editing = !note.hidden && action === "update";
    show(action === "undo" ? "Undoing…" : "Saving…", undefined);
    const typedTag = /(^|\s)#taste\b/i.test(draft);
    const text = tagged && !typedTag ? [draft.trim(), "#taste"].filter(Boolean).join("\n") : draft;
    const id = await chrome.runtime
      .sendMessage({ action, id: item.id, url: item.url, note: text })
      .catch(() => false);
    busy = false;
    if (id === "sign-in") {
      show("Sign in at ajinqya.com/workbench, then try again", action === "save" ? undefined : item, editing);
      if (editing) note.focus();
    } else if (!id) {
      show("Check Workbench and try again", action === "save" ? undefined : item, editing);
      if (editing) note.focus();
    } else if (action === "undo") {
      saved.delete(item.key);
      show("Removed from Stream");
    } else {
      const updated = { ...item, id, note: draft, tagged: tagged || typedTag };
      saved.set(item.key, updated);
      if (saved.size > 200) saved.delete(saved.keys().next().value);
      show("Saved to Stream", updated);
      if (action === "save") note.focus({ preventScroll: true });
      return true;
    }
  }

  save.onclick = (event) => {
    if (!event.isTrusted || !target || busy) return;
    const { card, ref, player } = target;
    if (!card.isConnected || candidate(card)?.ref.url !== ref.url) return clearTarget();
    const item = saved.get(ref.url);
    if (item) {
      show("Saved to Stream", item);
      return note.focus({ preventScroll: true });
    }
    const video = player?.querySelector("video.html5-main-video");
    const time =
      video?.readyState &&
      Number.isFinite(video.duration) &&
      video.getClientRects().length &&
      !player.classList.contains("ad-showing")
        ? Math.floor(video.currentTime)
        : ref.seconds;
    void send("save", { key: ref.url, url: referenceLink(ref, time) });
  };
  note.onfocus = () => {
    clearTimeout(timer);
    render();
  };
  note.oninput = () => {
    clearTimeout(timer);
    render();
  };
  note.onblur = () => {
    render();
    if (note.value === current?.note && !panel.matches(":hover")) timer = setTimeout(dismiss, 4000);
  };
  taste.onclick = () => {
    const draft = current.tagged ? note.value.replace(/(^|\s)#taste\b/gi, "").trim() : note.value;
    void send("update", current, draft, !current.tagged);
  };
  done.onclick = async () => {
    if (note.value === current.note) return dismiss();
    if (await send("update", current, note.value, current.tagged)) show("Saved to Stream");
  };
  undo.onclick = () => send("undo", current);
  close.onclick = dismiss;
  panel.onkeydown = (event) => {
    event.stopPropagation();
    if (event.isComposing) return;
    if (event.key === "Escape" && !busy) dismiss();
    if (!note.hidden && event.key === "Enter" && (event.metaKey || event.ctrlKey)) done.click();
  };
  panel.onpointerenter = () => clearTimeout(timer);
  panel.onpointerleave = () => {
    if (!busy && !root.activeElement && (!current || current.note === note.value))
      timer = setTimeout(dismiss, 4000);
  };
  let lastElement;
  function move(event) {
    if (!target && lastElement !== event.target) {
      lastElement = event.target;
      hover(event);
    }
  }
  function clearTarget() {
    lastElement = undefined;
    target = undefined;
    save.hidden = true;
  }
  async function sync(announce = false) {
    site = await chrome.runtime.sendMessage("state");
    if (site || announce) elevate();
    for (const [name, handler] of [
      ["pointerover", hover],
      ["pointermove", move],
      ["focusin", hover],
      ["scroll", clearTarget],
      ["resize", clearTarget],
    ]) {
      window[site ? "addEventListener" : "removeEventListener"](name, handler, true);
    }
    if (!site) {
      clearTarget();
      dismiss();
      if (!announce) host.remove();
    }
    if (announce && !busy && note.hidden)
      show(site ? "Hover to save to Stream" : "Workbench saves off");
  }
  chrome.runtime.onMessage.addListener((message) => {
    if (message === "announce") void sync(true);
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local") void sync();
  });
  void sync();
}
