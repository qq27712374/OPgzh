const byId = id => document.getElementById(id);
const storageKey = "editorialTemplates";
const fields = {name:"模板名称",label:"眉题",title:"标题",body:"正文",image:"图片 HTTPS 地址（选填）",imageAlt:"图片说明"};
let personal = [];
let selected = originals[0];
let draft = {...selected};
let activeFilter = "all";
let storageReady = false;
let favorites = new Set();
const favoritePending = new Set();

function status(message) {
  byId("status").textContent = message;
}
let applyQueue = Promise.resolve();
function applySelection(template) {
  if (!globalThis.chrome?.runtime?.id) return;
  const statusLine = byId("apply-status");
  statusLine.textContent = "正在应用到公众号正文选区…";
  applyQueue = applyQueue.then(async () => {
    try {
      const palette = Object.fromEntries(Object.keys(colors).map(key => [key,template[key]]));
      const result = await chrome.runtime.sendMessage({type:"editorial-apply",templateId:template.id,palette});
      statusLine.dataset.state = result?.applied ? "success" : "notice";
      statusLine.textContent = result?.message || "请先在中间正文选中标题，再点击右侧预览。";
    } catch {
      statusLine.textContent = "请刷新公众号编辑器，再选中文字应用模板。";
    }
  });
}
function makeButton(label, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}
function renderLibrary() {
  const filters = byId("filters");
  if (!filters.children.length) {
    for (const [key,label] of Object.entries({all:"全部", ...categories, personal:"我的"})) {
      const button = makeButton(label, () => {
        activeFilter = key;
        renderLibrary();
      });
      button.dataset.filter = key;
      filters.append(button);
    }
  }
  for (const button of filters.children) button.setAttribute("aria-pressed", button.dataset.filter === activeFilter);
  const query = byId("search").value.trim().toLowerCase();
  const visible = [...originals, ...personal].sort((left,right) =>
    Number(headingDesigns.has(right.design)) - Number(headingDesigns.has(left.design))
  ).filter(template =>
    (activeFilter === "all" || template.kind === activeFilter || (activeFilter === "personal" && (template.id.startsWith("user-") || favorites.has(template.id)))) &&
    [template.name,template.label,template.title,categories[template.kind]].some(value => value.toLowerCase().includes(query))
  );
  byId("count").textContent = `${visible.length} 款`;
  const catalog = byId("catalog");
  catalog.replaceChildren();
  if (!visible.length) {
    catalog.textContent = activeFilter === "personal" && !query ? "点击模板旁的星标，把常用样式收藏到这里。" : "暂无匹配模板";
    return;
  }
  for (const template of visible) {
    const button = makeButton("", () => {
      select(template);
      button.focus();
      applySelection(template);
    });
    button.className = "card";
    button.dataset.id = template.id;
    button.setAttribute("aria-pressed", template.id === selected.id);
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.setAttribute("aria-hidden","true");
    const sample = document.createElement("span");
    sample.className = "sample";
    sample.innerHTML = renderThumbnail(template);
    swatch.append(sample);
    const name = document.createElement("strong");
    name.textContent = template.name;
    const category = document.createElement("small");
    category.textContent = categories[template.kind];
    button.append(swatch,name,category);
    const card = document.createElement("div");
    card.className = "card-wrap";
    card.append(button,favoriteButton(template,favorites.has(template.id),toggleStudioFavorite));
    catalog.append(card);
  }
}
function refreshStudioFavorites() {
  const catalog = byId("catalog");
  if (activeFilter === "personal") {
    const focused = document.activeElement?.dataset.favoriteId;
    renderLibrary();
    if (focused) (catalog.querySelector('[data-favorite-id="'+CSS.escape(focused)+'"]') ||
      catalog.querySelector(".favorite") || byId("filters").querySelector('[aria-pressed="true"]'))?.focus();
    return;
  }
  for (const button of catalog.querySelectorAll(".favorite")) {
    const template = [...originals,...personal].find(entry => entry.id === button.dataset.favoriteId);
    if (template) syncFavoriteButton(button,template,favorites.has(template.id));
  }
}
async function toggleStudioFavorite(template) {
  if (!storageReady || favoritePending.has(template.id)) return;
  favoritePending.add(template.id);
  const next = !favorites.has(template.id);
  try {
    await chrome.storage.local.set({[favoriteKey(template.id)]:next});
    if (next) favorites.add(template.id);
    else favorites.delete(template.id);
    refreshStudioFavorites();
    const feedback = byId("apply-status");
    feedback.dataset.state = "success";
    feedback.textContent = next ? "已收藏「"+template.name+"」，可在「我的」查看。" : "已取消收藏「"+template.name+"」。";
  } catch {
    status("保存收藏失败，请重新打开模板库再试。");
  } finally {
    favoritePending.delete(template.id);
  }
}
function preview() {
  byId("selection").textContent = draft.name;
  byId("preview").innerHTML = renderTemplate(draft);
}
function field(key, label, type) {
  const wrapper = document.createElement("label");
  wrapper.textContent = label;
  const input = document.createElement(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") input.type = type;
  input.name = key;
  if (editableFields[key]) input.maxLength = editableFields[key];
  input.value = draft[key];
  input.addEventListener("input", () => {
    draft[key] = input.value;
    preview();
  });
  wrapper.append(input);
  return wrapper;
}
function select(template) {
  selected = template;
  draft = {...template};
  const editor = byId("editor");
  editor.replaceChildren();
  const keys = template.kind === "code" ? ["name","label","body"] : template.kind === "numbered" ? ["name","body"] : ["divider","chapter"].includes(template.kind) || headingDesigns.has(template.design)
    ? ["name","title"] : ["name","label","title","body"];
  if (template.kind === "card") keys.push("image","imageAlt");
  for (const key of keys) editor.append(field(key,template.kind === "code" && key === "label" ? "语言或说明（选填）" : fields[key],key === "body" || (key === "title" && template.kind === "chapter") ? "textarea" : "text"));
  const palette = document.createElement("div");
  palette.className = "colors";
  for (const [key,label] of Object.entries(colors)) palette.append(field(key,label,"color"));
  editor.append(palette);
  byId("remove").hidden = !selected.id.startsWith("user-");
  for (const button of byId("catalog").querySelectorAll(".card")) {
    button.setAttribute("aria-pressed", button.dataset.id === selected.id);
  }
  preview();
}
function validate(template) {
  if (!template || !Object.hasOwn(categories,template.kind)) throw Error("模板类型无效");
  const result = {kind:template.kind};
  if (template.kind === "title" && headingDesigns.has(template.design)) result.design = template.design;
  if (template.kind === "chapter" && chapterDesigns.has(template.design)) result.design = template.design;
  if (template.kind === "code" && codeDesigns.has(template.design)) result.design = template.design;
  for (const [key,max] of Object.entries(editableFields)) {
    const value = template[key] ?? "";
    if (typeof value !== "string" || value.length > max) throw Error(`${fields[key]}格式无效`);
    result[key] = value;
  }
  result.name = result.name.trim();
  if (!result.name || !result.title.trim()) throw Error("请填写模板名称和标题");
  if (result.image && !imageUrl(result.image)) throw Error("图片需要有效的 HTTPS 地址");
  for (const key of Object.keys(colors)) {
    if (typeof template[key] !== "string" || !/^#[0-9a-fA-F]{6}$/.test(template[key])) throw Error("颜色格式无效");
    result[key] = template[key];
  }
  return result;
}
async function replacePersonal(update) {
  if (!storageReady) throw Error("本地模板存储不可用");
  return navigator.locks.request(storageKey, async () => {
    const current = await chrome.storage.local.get({[storageKey]:[]});
    const next = update(current[storageKey]);
    if (next.length > 250) throw Error("本地最多保存 250 款自定义模板");
    await chrome.storage.local.set({[storageKey]:next});
    personal = next;
    renderLibrary();
  });
}
const newPersonal = template => ({...validate(template), id:"user-"+crypto.randomUUID()});
async function copy() {
  try {
    const template = validate(draft);
    const html = renderTemplate(template);
    const plain = template.kind === "code" ? template.body :
      (template.kind === "divider" ? [template.title] : [template.label,template.title,template.body]).filter(Boolean).join("\n");
    await navigator.clipboard.write([new ClipboardItem({
      "text/html":new Blob([html],{type:"text/html"}),
      "text/plain":new Blob([plain],{type:"text/plain"})
    })]);
    status("已复制，请在公众号编辑器中粘贴。");
  } catch (error) { status(`复制失败 · ${error.message}`); }
}
byId("search").addEventListener("input",renderLibrary);
byId("preview").addEventListener("click",() => applySelection(draft));
byId("preview").addEventListener("keydown",event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  applySelection(draft);
});
byId("apply-preview").addEventListener("click",() => applySelection(draft));
byId("delete-heading").addEventListener("click",async () => {
  try {
    const result = await chrome.runtime.sendMessage({type:"editorial-remove"});
    byId("apply-status").dataset.state = result?.applied ? "success" : "notice";
    byId("apply-status").textContent = result?.message || "先点击正文里要删除的标题或空框。";
  } catch {
    byId("apply-status").textContent = "请刷新公众号编辑器后重试。";
  }
});
byId("open-tab").addEventListener("click",() => chrome.tabs.create({url:chrome.runtime.getURL("index.html")}));
byId("editor").addEventListener("submit",event => event.preventDefault());
byId("copy-preview").addEventListener("click",copy);
byId("reset").addEventListener("click",() => {
  select(selected);
  status("已恢复模板内容。");
});
byId("save").addEventListener("click",async () => {
  try {
    const entry = newPersonal(draft);
    await replacePersonal(current => [...current,entry]);
    select(entry);
    status("已保存到我的模板。");
  } catch (error) { status(error.message); }
});
byId("remove").addEventListener("click",async () => {
  const id = selected.id;
  try {
    await replacePersonal(current => current.filter(template => template.id !== id));
    if (selected.id === id) select(originals[0]);
    status("已删除自定义模板。");
  } catch (error) { status(error.message); }
});
byId("export").addEventListener("click",() => {
  const file = new Blob([JSON.stringify({version:1,templates:personal.map(validate)},null,2)],{type:"application/json"});
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "editorial-studio-templates.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  status("已导出我的模板。");
});
byId("import").addEventListener("click",() => byId("file").click());
byId("file").addEventListener("change",async event => {
  const [file] = event.target.files;
  if (!file) return;
  try {
    if (file.size > 2000000) throw Error("模板文件需小于 2 MB");
    const data = JSON.parse(await file.text());
    if (data?.version !== 1 || !Array.isArray(data.templates) || data.templates.length > 250) throw Error("请选择 OP排版助手导出的模板 JSON");
    const entries = data.templates.map(newPersonal);
    await replacePersonal(current => [...current,...entries]);
    activeFilter = "personal";
    byId("search").value = "";
    if (entries.length) select(entries[0]);
    renderLibrary();
    status(`已导入 ${entries.length} 款模板。`);
  } catch (error) { status(`导入失败 · ${error.message}`); }
  finally { event.target.value = ""; }
});
renderLibrary();
select(selected);
if (globalThis.chrome?.storage) {
  chrome.storage.onChanged.addListener((changes,area) => {
    if (area !== "local") return;
    const favoriteChanged = updateFavoriteSet(favorites,changes);
    if (changes[storageKey]) {
      personal = changes[storageKey].newValue ?? [];
      renderLibrary();
    } else if (favoriteChanged) refreshStudioFavorites();
  });
  chrome.storage.local.get(null).then(data => {
    personal = data[storageKey] ?? [];
    favorites = templateFavorites(data);
    storageReady = true;
    renderLibrary();
  }).catch(() => status("读取本地模板失败。"));
}
