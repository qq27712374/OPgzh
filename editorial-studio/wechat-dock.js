function createEditorialDock(extensionCall, signal) {
  const preference = "editorialDockOpen";
  let opened = innerWidth >= 1100;
  let category = "all";
  let active = "";
  let entries = [];
  let pending = false;
  let favorites = new Set();
  const favoritePending = new Set();
  const accessibleIcon = chrome.runtime.getURL("icons/op-32.png");
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;top:122px;left:12px;z-index:10001";
  const shadow = host.attachShadow({mode:"open"});
  shadow.innerHTML = `
    <style>
      :host{font:14px/1.45 system-ui,"Microsoft YaHei",sans-serif;color:#182923;--line:#e0ebe3}
      *{box-sizing:border-box}
      button,input{font:inherit;color:inherit}
      button{cursor:pointer;background:#fff;border:1px solid var(--line);border-radius:8px;padding:5px 8px}
      button:focus-visible,input:focus-visible{outline:2px solid #188f5b;outline-offset:2px}
      button:hover{border-color:#70a98a}
      [hidden]{display:none!important}
      .dock{width:max-content;max-width:calc(100vw - 24px);display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:15px;overflow:hidden;box-shadow:0 4px 10px #122c1e0b,0 16px 42px #173b251c}
      .dock.open{width:min(320px,calc(100vw - 24px));max-height:calc(100dvh - var(--dock-top,122px) - 16px)}
      .bar,.brand,.footer,.caption{display:flex;align-items:center}
      .bar,.footer,.caption{justify-content:space-between;gap:8px}
      .bar{padding:8px 11px;cursor:grab;touch-action:none}
      .brand{gap:6px;white-space:nowrap}
      .brand img{width:30px;height:30px;pointer-events:none}
      .grip{width:9px;height:13px;background:radial-gradient(circle,#779689 1px,transparent 1.4px) 0 0/4px 4px;opacity:.8}
      .switch{position:relative;width:39px;height:24px;border-radius:20px;padding:0;background:#dce6df;border-color:#ccd9d1}
      .switch::after{content:"";position:absolute;width:16px;height:16px;left:3px;top:3px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #183b2940;transition:transform .16s ease}
      .switch[aria-checked=true]{background:linear-gradient(130deg,#1cb676,#07854e);border-color:#0c9658}
      .switch[aria-checked=true]::after{transform:translateX(15px)}
      .hanger{position:fixed;right:6px;top:clamp(132px,31dvh,calc(100dvh - 210px));width:44px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:9px 4px 8px;border:1px solid #dce8df;border-radius:11px 5px 5px 11px;background:#fff;box-shadow:0 3px 11px #1639281c;color:#244536;cursor:grab;touch-action:none}
      .hanger img{display:block;width:27px;height:27px}
      .hanger>*{pointer-events:none}
      .hanger-label{writing-mode:vertical-rl;letter-spacing:.11em;font-size:13px;font-weight:650;line-height:1.3}
      .hanger-icon{width:14px;height:14px;display:block;color:#158451}
      .hanger[aria-expanded=true]{background:#f3faf5;border-color:#a9d8bc}
      .hanger[aria-expanded=true] .hanger-icon{transform:rotate(180deg)}
      .panel{background:#f6faf7;border-top:1px solid var(--line);min-height:0;display:flex;flex-direction:column}
      .controls{padding:8px 10px 6px}
      input{display:block;width:100%;background:#fff;border:1px solid var(--line);border-radius:9px;padding:7px 9px}
      nav{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}
      nav button{border-radius:20px;padding:3px 7px;font-size:11px}
      nav button[aria-pressed=true]{background:#e3f6ea;border-color:#a9d8bd;color:#075f39;font-weight:650}
      .status{font-size:12px;margin:0;padding:5px 10px;background:#eaf5ed;color:#345a45;min-height:27px}
      .status[data-state=success]{background:#dff5e7;color:#075d37}
      .status[data-state=notice]{background:#fff4de;color:#765224}
      .list{display:grid;gap:6px;padding:8px 10px;overflow:auto;overscroll-behavior:contain;min-height:0}
      .tile{width:100%;padding:5px 7px 6px;min-width:0;border-radius:10px;text-align:left}
      .tile[aria-pressed=true]{background:#f2fbf5;border-color:#15915b}
      .tile-wrap{position:relative;min-width:0}
      .favorite{position:absolute;right:10px;top:8px;z-index:1;width:34px;height:34px;padding:6px;display:grid;place-items:center;background:#fff;border-color:#dce8df;color:#557466;border-radius:9px;box-shadow:0 1px 4px #193c2710}
      .favorite svg{width:19px;height:19px;fill:none}
      .favorite[aria-pressed=true]{background:#fff5df;color:#8c560a;border-color:#e8c17d}
      .favorite[aria-pressed=true] svg{fill:#f6c767}
      .thumbnail{position:relative;display:block;height:54px;overflow:hidden;background:#f0f5f1;border-radius:6px}
      .thumbnail:has([data-editorial-heading=crystal]){height:74px}
      .thumbnail:has([data-editorial-heading=crystal]) .sample{left:46%;width:132%}
      .thumbnail:has([data-editorial-chapter]){height:86px}
      .thumbnail:has([data-editorial-chapter]) .sample>[data-editorial-chapter]{margin:0!important;padding:0 18px}
      .sample{position:absolute;left:50%;top:50%;width:150%;transform:translate(-50%,-50%) scale(.62);pointer-events:none}
      .sample>section{margin:0!important}
      .caption{padding:3px 1px 0;font-size:12px;font-weight:650}
      small{color:#52685c;font-size:11px;font-weight:400}
      .footer{border-top:1px solid var(--line);padding:6px 10px}
      .footer button{font-size:11px}
      .settings{border-top:1px solid var(--line);padding:6px 10px;font-size:12px}
      .settings summary{cursor:pointer;color:#24553f;font-weight:650}
      .settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:5px}
      .settings label{display:grid;gap:2px}
      .settings input{padding:4px 6px}
      .settings button{font-size:11px}
      @media(max-height:650px){.thumbnail{height:44px}}
      @media(prefers-reduced-motion:reduce){.switch::after{transition:none}}
    </style>
    <section class="dock" aria-label="OP排版助手">
      <header class="bar" title="拖动此处移动面板">
        <span class="brand"><span class="grip" aria-hidden="true"></span><img src="${accessibleIcon}" alt=""><strong>OP排版助手</strong></span>
        <button class="switch" type="button" role="switch" aria-label="显示左侧模板面板" aria-controls="op-templates"></button>
      </header>
      <div class="panel" id="op-templates">
        <div class="controls">
          <input type="search" placeholder="搜索模板" aria-label="搜索模板">
          <nav aria-label="模板分类"></nav>
        </div>
        <p class="status" role="status">选中正文，再点击模板应用。</p>
        <div class="list" aria-label="模板列表"></div>
        <details class="settings">
          <summary>标题间距与空行</summary>
          <div class="settings-grid">
            <label>上距（px）<input class="spacing-top" type="number" min="0" max="80" value="12"></label>
            <label>下距（px）<input class="spacing-bottom" type="number" min="0" max="80" value="12"></label>
            <button class="spacing-apply" type="button">应用到当前标题</button>
            <button class="trim" type="button">清理相邻空行</button>
            <button class="caret-above" type="button">光标到标题上方</button>
            <button class="caret-below" type="button">光标到标题下方</button>
          </div>
        </details>
        <footer class="footer"><small class="count"></small><button class="remove" type="button">删除点中的标题或空框</button></footer>
      </div>
    </section>
    <button class="hanger" type="button" aria-controls="op-templates" aria-label="展开左侧快捷排版" aria-expanded="false">
      <img src="${accessibleIcon}" alt="">
      <span class="hanger-label">快捷排版</span>
      <svg class="hanger-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3m4-4L3 8l4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>`;
  const find = selector => shadow.querySelector(selector);
  const list = find(".list");
  const toggle = find(".switch");
  const hanger = find(".hanger");
  const search = find("input");
  const filters = find("nav");
  const status = find(".status");
  const spacingTop = find(".spacing-top");
  const spacingBottom = find(".spacing-bottom");
  const readSpacing = () => headingSpacing({top:spacingTop.valueAsNumber,bottom:spacingBottom.valueAsNumber});
  extensionCall(() => chrome.storage.local.get("editorialHeadingSpacing")).then(data => {
    if (!data || signal.aborted) return;
    const spacing = headingSpacing(data.editorialHeadingSpacing);
    spacingTop.value = spacing.top;
    spacingBottom.value = spacing.bottom;
  }).catch(() => {});
  for (const input of [spacingTop,spacingBottom]) input.addEventListener("change",() => {
    const spacing = readSpacing();
    spacingTop.value = spacing.top;
    spacingBottom.value = spacing.bottom;
    void extensionCall(() => chrome.storage.local.set({editorialHeadingSpacing:spacing}));
  });
  const positions = [];

  function movable(handle, target, key) {
    let position;
    let pointer;
    let suppressClick = false;
    function place(point) {
      const bounds = target.getBoundingClientRect();
      const right = Math.max(0,innerWidth - bounds.width - 6);
      const visibleHeight = target === host && opened ? Math.min(280,innerHeight * .55) : bounds.height;
      const bottom = Math.max(0,innerHeight - visibleHeight - 16);
      position = {x:Math.max(0,Math.min(point.x,right)),y:Math.max(0,Math.min(point.y,bottom))};
      target.style.left = position.x + "px";
      target.style.top = position.y + "px";
      target.style.right = "auto";
      if (target === host) target.style.setProperty("--dock-top",position.y + "px");
    }
    positions.push(() => { if (position) place(position); });
    handle.addEventListener("dragstart",event => event.preventDefault());
    handle.addEventListener("pointerdown",event => {
      if (event.button !== 0 || (handle !== target && event.target.closest("button"))) return;
      suppressClick = false;
      const bounds = target.getBoundingClientRect();
      pointer = {id:event.pointerId,x:event.clientX,y:event.clientY,left:bounds.left,top:bounds.top};
      handle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    handle.addEventListener("pointermove",event => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (!suppressClick && Math.hypot(dx,dy) < 5) return;
      suppressClick = true;
      place({x:pointer.left+dx,y:pointer.top+dy});
    });
    function finish(event) {
      if (!pointer || pointer.id !== event.pointerId) return;
      pointer = null;
      if (suppressClick) void extensionCall(() => chrome.storage.local.set({[key]:position}));
    }
    handle.addEventListener("pointerup",finish);
    handle.addEventListener("pointercancel",finish);
    handle.addEventListener("click",event => {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.stopImmediatePropagation();
    },true);
    extensionCall(() => chrome.storage.local.get(key)).then(data => {
      if (signal.aborted) return;
      const saved = data?.[key];
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) place(saved);
    }).catch(() => {});
  }

  function show(isOpen) {
    opened = isOpen;
    find(".panel").hidden = !opened;
    find(".dock").classList.toggle("open",opened);
    toggle.setAttribute("aria-checked",String(opened));
    toggle.title = opened ? "收起模板面板" : "打开模板面板";
    const hangerLabel = opened ? "收起左侧快捷排版" : "展开左侧快捷排版";
    hanger.setAttribute("aria-expanded",String(opened));
    hanger.setAttribute("aria-label",hangerLabel);
    hanger.title = hangerLabel + "，也可拖动调整位置";
    requestAnimationFrame(() => positions.forEach(reposition => reposition()));
  }
  function setOpen(isOpen) {
    show(isOpen);
    void extensionCall(() => chrome.storage.local.set({[preference]:isOpen}));
  }
  async function act(request) {
    if (pending) return;
    pending = true;
    try {
      const result = await extensionCall(() => chrome.runtime.sendMessage(request));
      if (signal.aborted) return;
      if (result?.applied && request.templateId) active = request.templateId;
      if (result?.applied && request.type === "editorial-remove") active = "";
      for (const tile of list.querySelectorAll("button")) {
        tile.setAttribute("aria-pressed",String(tile.dataset.id === active));
      }
      status.dataset.state = result?.applied ? "success" : "notice";
      status.textContent = result?.message || "请先选中正文，再点击模板。";
    } catch {
      status.dataset.state = "notice";
      status.textContent = "请刷新公众号编辑器后重试。";
    } finally {
      pending = false;
    }
  }
  function render() {
    const query = search.value.trim().toLowerCase();
    const matches = entries.filter(template =>
      (category === "all" || category === template.kind || (category === "personal" && (template.id.startsWith("user-") || favorites.has(template.id)))) &&
      [template.name,template.title,categories[template.kind]].some(text => text.toLowerCase().includes(query)));
    find(".count").textContent = matches.length + " 款模板";
    list.replaceChildren();
    if (!matches.length) {
      list.textContent = category === "personal" && !query ? "点击任意模板上的星标，即可收藏到这里。" : "暂无匹配模板";
      return;
    }
    for (const template of matches) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.dataset.id = template.id;
      tile.setAttribute("aria-pressed",String(template.id === active));
      const thumbnail = document.createElement("div");
      thumbnail.className = "thumbnail";
      thumbnail.setAttribute("aria-hidden","true");
      const sample = document.createElement("div");
      sample.className = "sample";
      sample.innerHTML = renderThumbnail(template);
      thumbnail.append(sample);
      const caption = document.createElement("span");
      caption.className = "caption";
      const name = document.createElement("span");
      name.textContent = template.name;
      const kind = document.createElement("small");
      kind.textContent = categories[template.kind];
      caption.append(name,kind);
      tile.append(thumbnail,caption);
      tile.addEventListener("click",() => act({type:"editorial-apply",templateId:template.id,spacing:readSpacing()}));
      const card = document.createElement("div");
      card.className = "tile-wrap";
      card.append(tile,favoriteButton(template,favorites.has(template.id),toggleFavorite));
      list.append(card);
    }
  }
  function refreshFavorites() {
    if (category === "personal") {
      const focused = shadow.activeElement?.dataset.favoriteId;
      render();
      if (focused) {
        const next = list.querySelector('[data-favorite-id="'+CSS.escape(focused)+'"]') || list.querySelector(".favorite");
        if (next) next.focus();
        else filters.querySelector('[aria-pressed="true"]')?.focus();
      }
      return;
    }
    for (const button of list.querySelectorAll(".favorite")) {
      const template = entries.find(entry => entry.id === button.dataset.favoriteId);
      if (template) syncFavoriteButton(button,template,favorites.has(template.id));
    }
  }
  async function toggleFavorite(template) {
    if (favoritePending.has(template.id)) return;
    favoritePending.add(template.id);
    const next = !favorites.has(template.id);
    const saved = await extensionCall(async () => {
      await chrome.storage.local.set({[favoriteKey(template.id)]:next});
      return true;
    });
    favoritePending.delete(template.id);
    if (!saved || signal.aborted) return;
    if (next) favorites.add(template.id);
    else favorites.delete(template.id);
    refreshFavorites();
    status.dataset.state = "success";
    status.textContent = next ? "已收藏「"+template.name+"」，可在「我的」查看。" : "已取消收藏「"+template.name+"」。";
  }
  for (const [key,label] of Object.entries({all:"全部",...categories,personal:"我的"})) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-pressed",String(key === category));
    button.addEventListener("click",() => {
      category = key;
      for (const peer of filters.children) peer.setAttribute("aria-pressed",String(peer === button));
      render();
    });
    filters.append(button);
  }
  search.addEventListener("input",render);
  movable(find(".bar"),host,"editorialDockPosition");
  movable(hanger,hanger,"editorialShortcutPosition");
  addEventListener("resize",() => positions.forEach(reposition => reposition()),{passive:true,signal});
  toggle.addEventListener("click",() => setOpen(!opened));
  hanger.addEventListener("click",() => setOpen(!opened));
  find(".remove").addEventListener("click",() => act({type:"editorial-remove"}));
  find(".spacing-apply").addEventListener("click",() => act({type:"editorial-spacing",spacing:readSpacing()}));
  find(".trim").addEventListener("click",() => act({type:"editorial-trim"}));
  find(".caret-above").addEventListener("click",() => act({type:"editorial-caret",side:"above"}));
  find(".caret-below").addEventListener("click",() => act({type:"editorial-caret",side:"below"}));
  shadow.addEventListener("pointerdown",event => {
    if (event.target.closest("button")) event.preventDefault();
  });
  shadow.addEventListener("keydown",event => {
    if (event.key === "Escape" && opened) {
      toggle.focus();
      setOpen(false);
    }
  });
  show(opened);
  extensionCall(() => chrome.storage.local.get(preference)).then(data => {
    if (!signal.aborted && typeof data?.[preference] === "boolean") show(data[preference]);
  }).catch(() => {});
  extensionCall(() => chrome.storage.local.get(null)).then(data => {
    if (!data || signal.aborted) return;
    favorites = templateFavorites(data);
    refreshFavorites();
  });
  void extensionCall(() => chrome.storage.onChanged.addListener((changes,area) => {
    if (!signal.aborted && area === "local" && updateFavoriteSet(favorites,changes)) refreshFavorites();
  }));
  return {
    host,
    update(templates) {
      entries = [...templates].sort((a,b) => Number(headingDesigns.has(b.design)) - Number(headingDesigns.has(a.design)));
      render();
    }
  };
}
