const editorSelector = '[contenteditable="true"]';
const articleSelector = '#ueditor_0, #ueditor_1, .ProseMirror, .ql-editor, [data-placeholder*="正文"], [data-placeholder*="请输入内容"], #js_editor, .editor_area, .edui-editor, .rich_media_content, .js_editor_content';
const chapterSelector = "[data-editorial-chapter]";
const chapterDigits = "[data-editorial-chapter-number]";
const styledTitle = "[data-editorial-chapter-title],[data-editorial-crystal-title]";
const crystalFaceSelector = '[data-editorial-heading="crystal"]';
const compact = text => text.replace(/[\s\u200B\uFEFF]/g,"");
let captured;
let editable;
let applying = false;
let lastApplied;
let deleteTarget;
let availableTemplates = originals;
let dock;
const editorSession = new AbortController();
const editorEvents = {signal:editorSession.signal};

function stopEditorSession() {
  if (editorSession.signal.aborted) return;
  editorSession.abort();
  dock?.host.remove();
  captured = editable = lastApplied = deleteTarget = null;
}

async function editorExtensionCall(action) {
  if (editorSession.signal.aborted) return;
  try {
    if (!globalThis.chrome?.runtime?.id) {
      stopEditorSession();
      return;
    }
    return await action();
  } catch (error) {
    if (/extension context invalidated/i.test(error?.message ?? String(error))) stopEditorSession();
  }
}

function articleEditor(node) {
  const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
  const root = element?.closest(editorSelector);
  if (!root || root.matches("input,textarea,[role=searchbox]")) return null;
  if (root.closest('[data-placeholder*="标题"], [data-placeholder*="摘要"]')) return null;
  if (!root.closest(articleSelector) && (!/\/cgi-bin\/appmsg(?:\/|$)/.test(location.pathname) ||
      root.getBoundingClientRect().height < 160)) return null;
  return root;
}
function trackSelection() {
  if (applying) return;
  const selection = document.getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  const start = articleEditor(range.startContainer);
  if (!start || articleEditor(range.endContainer) !== start) return;
  if (lastApplied?.element.contains(range.commonAncestorContainer)) return;
  if (range.collapsed && (captured && !captured.collapsed || !document.hasFocus())) return;
  lastApplied = null;
  editable = start;
  captured = range.cloneRange();
  if (!range.collapsed || deleteTarget) registerFrame();
}
function selectionStyleSnapshot() {
  const selection = document.getSelection();
  const range = selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) :
    captured && !captured.collapsed ? captured : null;
  if (!range) return null;
  const text = range.toString().trim();
  if (!text) return null;
  const start = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
  const path = [];
  for (let node = start; node && node !== document.body; node = node.parentElement) path.push(node);
  const styles = path.map(node => getComputedStyle(node));
  const hex = value => {
    const match = value.match(/[\d.]+/g);
    if (!match || match.length < 3) return null;
    return "#" + match.slice(0,3).map(item => Math.max(0,Math.min(255,Math.round(Number(item)))).toString(16).padStart(2,"0")).join("");
  };
  const font = styles[0] || getComputedStyle(start);
  const color = hex(font.color) || "#263642";
  const paperValue = styles.map(style => style.backgroundColor)
    .find(value => value && !/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)/.test(value)) || "rgb(255, 255, 255)";
  const border = styles.find(style => parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none");
  const block = styles.find(style => ["block","flex","grid"].includes(style.display)) || styles.at(-1) || font;
  return {text:text.slice(0,160),ink:color,paper:hex(paperValue) || "#ffffff",accent:border ? hex(border.borderTopColor) || color : color,
    fontSize:Math.max(12,Math.min(40,parseFloat(font.fontSize) || 20)),
    paddingX:Math.max(0,Math.min(36,parseFloat(styles.find(style => parseFloat(style.paddingLeft) > 0)?.paddingLeft) || 10)),
    borderWidth:Math.max(0,Math.min(8,parseFloat(border?.borderTopWidth) || 0)),weight:parseInt(font.fontWeight,10) >= 600 ? "bold" : "normal",
    italic:font.fontStyle === "italic",lineHeight:parseFloat(font.lineHeight) / Math.max(1,parseFloat(font.fontSize)),
    align:["left","center","right"].includes(block.textAlign) ? block.textAlign : "left"};
}
function registerFrame() {
  void editorExtensionCall(() => chrome.runtime.sendMessage({type:"editorial-selection"}));
}
function mountDock() {
  const editorRoute = /\/cgi-bin\/appmsg(?:\/|$)/.test(location.pathname) &&
    /(?:action=(?:edit|create)|appmsg_edit)/.test(location.search);
  if (!editorRoute && ![...document.querySelectorAll(editorSelector)].some(articleEditor)) return false;
  void editorExtensionCall(() => {
    if (dock) return;
    dock = createEditorialDock(editorExtensionCall,editorSession.signal);
    dock.update(availableTemplates);
    document.body.append(dock.host);
  });
  return true;
}
if (window === window.top && !mountDock()) {
  const observer = new MutationObserver(() => {
    if (mountDock()) observer.disconnect();
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["contenteditable"]});
  setTimeout(() => observer.disconnect(),30000);
  editorSession.signal.addEventListener("abort",() => observer.disconnect(),{once:true});
}

const inlineTags = new Set(["STRONG","B","EM","I","U","S","SUB","SUP","CODE"]);
const paragraphTags = new Set(["P","DIV","SECTION","LI","BLOCKQUOTE","H1","H2","H3","H4","H5","H6"]);
function codeSelection(fragment) {
  let text = "";
  let nextLine = false;
  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (nextLine && text && !text.endsWith("\n")) text += "\n";
      nextLine = false;
      text += node.data;
      return;
    }
    if (node.nodeName === "BR") {
      text += "\n";
      nextLine = false;
      return;
    }
    const block = paragraphTags.has(node.tagName) || node.tagName === "PRE";
    if (block) nextLine = true;
    for (const child of node.childNodes) visit(child);
    if (block) nextLine = true;
  }
  visit(fragment);
  return text.replace(/\r\n?/g,"\n").replace(/\u00a0/g," ");
}
function formatSelection(node) {
  if (node.nodeType === Node.TEXT_NODE) return richText(node.data);
  if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return "";
  const inner = [...node.childNodes].map(formatSelection).join("");
  const tag = node.tagName;
  if (tag === "BR") return "<br>";
  if (tag === "A") {
    const url = imageUrl(node.href);
    return url ? `<a href="${escapeHtml(url)}">${inner}</a>` : inner;
  }
  if (paragraphTags.has(tag)) return `<br>${inner}<br>`;
  return inlineTags.has(tag) ? `<${tag.toLowerCase()}>${inner}</${tag.toLowerCase()}>` : inner;
}
function headingAt(element) {
  const editor = element?.closest?.(editorSelector);
  for (let node = element; editor && node !== editor; node = node.parentElement) {
    if (node.matches(chapterSelector) && node.querySelector(chapterDigits)) return node;
    if (node.hasAttribute("data-editorial-heading") || node.hasAttribute("data-editorial-capture")) return node;
    if (node.tagName === "SECTION" && node.children.length === 1 &&
        node.firstElementChild.hasAttribute("data-editorial-heading")) return node.firstElementChild;
    if (node.tagName !== "SPAN") continue;
    if (headingDesigns.has(node.dataset.editorialHeading)) return node;
    if (node.style.position === "relative" && node.style.display === "inline-block" &&
        node.querySelector('[aria-hidden="true"][style*="position:absolute"]') &&
        (node.style.borderTopColor === "rgb(212, 230, 255)" || node.style.backgroundImage.includes("linear-gradient(105deg"))) return node;
  }
  return null;
}
function isEmptyRow(node) {
  return node?.matches?.("p,div") && !compact(node.textContent) &&
    [...node.querySelectorAll("*")].every(child => child.matches("br,span") &&
      !child.hasAttribute("data-editorial-heading") && child.getAttribute("contenteditable") !== "false");
}
function notifyHeadingEdit(editor,type) {
  editor.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:type}));
}
function headingRow(block,editor) {
  const row = block.closest("p,h1,h2,h3,h4,h5,h6");
  if (row && row !== editor && compact(row.textContent) === compact(block.textContent) &&
      !row.querySelector("img,video,iframe,table,svg,[contenteditable=false]")) return row;
  return block;
}
function putCaret(editor,node,offset) {
  editor.focus({preventScroll:true});
  document.getSelection().collapse(node,offset);
}
function createHeadingCaret(block,editor,side) {
  const before = side === "above";
  const row = headingRow(block,editor);
  if (row === block && row.tagName === "SPAN" && row.parentElement !== editor) {
    const direction = before ? "previousSibling" : "nextSibling";
    const near = row[direction];
    let line = near?.nodeName === "BR" ? near : document.createElement("br");
    let added = !line.isConnected;
    if (added) row[before ? "before" : "after"](line);
    const beyond = line[direction];
    if (beyond?.nodeName !== "BR" && (before ? beyond : true)) {
      line[before ? "before" : "after"](document.createElement("br"));
      added = true;
    }
    const index = [...line.parentNode.childNodes].indexOf(line);
    putCaret(editor,line.parentNode,index + (before ? 0 : 1));
    if (added) notifyHeadingEdit(editor,"insertParagraph");
  } else {
    let empty = row[before ? "previousElementSibling" : "nextElementSibling"];
    const added = !isEmptyRow(empty);
    if (added) {
      empty = document.createElement("p");
      empty.append(document.createElement("br"));
      row[before ? "before" : "after"](empty);
    }
    putCaret(editor,empty,0);
    if (added) notifyHeadingEdit(editor,"insertParagraph");
  }
  return {applied:true,message:before ? "光标已放到标题上方空行。" : "光标已放到标题下方空行。"};
}
function editHeading(request) {
  const heading = deleteTarget?.isConnected ? deleteTarget : lastApplied?.element;
  if (!heading?.isConnected) return null;
  const editor = articleEditor(heading);
  if (!editor) return null;
  deleteTarget = heading;
  const parent = heading.parentElement;
  const block = parent !== editor && parent.tagName === "SECTION" && parent.childNodes.length === 1 ? parent : heading;
  if (request.type === "editorial-heading-caret") return createHeadingCaret(block,editor,request.side);
  if (request.type === "editorial-adjust-heading") {
    const {top,bottom} = headingSpacing(request.spacing);
    block.style.marginTop = top + "px";
    block.style.marginBottom = bottom + "px";
    if (block !== heading) {
      block.style.paddingTop = "0";
      block.style.paddingBottom = "0";
    }
    notifyHeadingEdit(editor,"formatBlock");
    return {applied:true,message:`标题间距已调整为上 ${top}px、下 ${bottom}px。`};
  }
  let removed = 0;
  const paragraph = block.closest("p,h1,h2,h3,h4,h5,h6") || block;
  for (const direction of ["previousElementSibling","nextElementSibling"]) {
    let next = paragraph[direction];
    while (isEmptyRow(next)) {
      const empty = next;
      next = next[direction];
      empty.remove();
      removed++;
    }
  }
  for (const direction of ["previousSibling","nextSibling"]) {
    for (let node = block[direction]; node?.nodeName === "BR" && node[direction]?.nodeName === "BR"; node = block[direction]) {
      node.remove();
      removed++;
    }
  }
  if (removed) notifyHeadingEdit(editor,"deleteContent");
  return {applied:removed > 0,message:removed ? `已清理标题相邻的 ${removed} 个空行。` : "这个标题前后没有可清理的独立空行。"};
}
function protectHeadingBoundary(event) {
  if (!["Backspace","Delete"].includes(event.key) || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const selection = document.getSelection();
  if (!selection?.isCollapsed || !selection.anchorNode) return;
  const anchor = selection.anchorNode;
  const editor = articleEditor(anchor);
  if (!editor) return;
  const previous = event.key === "Backspace";
  const direction = previous ? "previousElementSibling" : "nextElementSibling";
  const row = (anchor.nodeType === Node.ELEMENT_NODE ? anchor : anchor.parentElement)?.closest("p,div");
  const containsHeading = node => node?.matches?.(chapterSelector + ",[data-editorial-heading]") ||
    node?.querySelector?.(chapterSelector + ",[data-editorial-heading]");
  if (row !== editor && isEmptyRow(row) &&
      (containsHeading(row.previousElementSibling) || containsHeading(row.nextElementSibling))) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const parent = row.parentNode;
    const index = [...parent.childNodes].indexOf(row);
    row.remove();
    putCaret(editor,parent,index);
    notifyHeadingEdit(editor,"deleteContent");
    return;
  }
  let container = anchor;
  let offset = selection.anchorOffset;
  if (anchor.nodeType === Node.TEXT_NODE) {
    if (offset !== (previous ? 0 : anchor.length)) return;
    container = anchor.parentElement;
    offset = [...container.childNodes].indexOf(anchor) + Number(!previous);
  }
  if (container.nodeType !== Node.ELEMENT_NODE) return;
  const next = container.childNodes[offset + (previous ? -1 : 0)];
  const opposite = container.childNodes[offset + (previous ? 0 : -1)];
  if (next?.nodeName === "BR" && opposite?.nodeName === "BR" &&
      [...container.children].some(containsHeading)) {
    event.preventDefault();
    event.stopImmediatePropagation();
    next.remove();
    putCaret(editor,container,offset - Number(previous));
    notifyHeadingEdit(editor,"deleteContent");
  } else if (containsHeading(next) && !headingAt(anchor)) {
    event.preventDefault();
    event.stopImmediatePropagation();
  } else if (row && row !== editor && !headingAt(container) && containsHeading(row[direction])) {
    const edge = document.createRange();
    edge.selectNodeContents(row);
    if (previous) edge.setEnd(anchor,selection.anchorOffset);
    else edge.setStart(anchor,selection.anchorOffset);
    if (!compact(edge.toString()) && !edge.cloneContents().querySelector("img,video,iframe,table,svg")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
}
function renumberChapters(editor) {
  editor.querySelectorAll(chapterDigits).forEach((digits,index) => {
    const number = chapterNumber(index + 1);
    if (digits.textContent !== number) digits.textContent = number;
  });
}
function removeHeading() {
  const target = deleteTarget || lastApplied?.element;
  if (!target?.isConnected || !articleEditor(target) || (!headingAt(target) && target !== lastApplied?.element)) return null;
  const range = document.createRange();
  const wrapper = target.parentElement;
  range.selectNode(wrapper.tagName === "SECTION" && wrapper.childNodes.length === 1 ? wrapper : target);
  const editor = articleEditor(target);
  editor.focus({preventScroll:true});
  const selection = document.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  const removed = document.execCommand("delete",false);
  if (removed) renumberChapters(editor);
  deleteTarget = null;
  lastApplied = null;
  captured = null;
  return {applied:removed,message:removed ? "已删除指定标题或空框。可用 Ctrl+Z 撤销。" : "编辑器未接受删除，请重新点击该标题或空框。"};
}

function ensureCrystalContrast(face,paper,ink) {
  if (!face) return;
  const contrastState = value => {
    if (!value || value === "transparent" || /rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)/i.test(value)) return "missing";
    const channels = value.match(/[\d.]+/g)?.slice(0,3).map(Number);
    if (!channels || channels.length !== 3) return "missing";
    const luminance = channels.map(channel => {
      const normalized = channel / 255;
      return normalized <= .04045 ? normalized / 12.92 : ((normalized + .055) / 1.055) ** 2.4;
    });
    return .2126*luminance[0] + .7152*luminance[1] + .0722*luminance[2] > .46 ? "light" : "dark";
  };
  if (contrastState(getComputedStyle(face).backgroundColor) !== "dark") face.style.backgroundColor = paper;
  const title = face.querySelector("[data-editorial-crystal-title]");
  if (title) {
    title.style.color = "#ffffff";
    title.style.webkitTextFillColor = "#ffffff";
    title.style.backgroundColor = "transparent";
  }
  if (contrastState(getComputedStyle(face).backgroundColor) !== "dark") {
    if (title) {
      title.style.backgroundColor = paper;
      if (contrastState(getComputedStyle(title).backgroundColor) !== "dark") {
        const fallbackInk = "#173a59";
        title.style.color = fallbackInk;
        title.style.webkitTextFillColor = fallbackInk;
      }
    }
  }
}

function apply(template, selectionOnly = false, spacing) {
  const report = (applied,messageText) => {

    return {applied,message:messageText};
  };
  let previous = lastApplied?.element.isConnected && editable?.contains(lastApplied.element) &&
    lastApplied.element.textContent === lastApplied.text ? lastApplied : null;
  if (!previous && captured && !captured.collapsed) {
    const node = captured.startContainer;
    const element = (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest(chapterSelector + ",[data-editorial-heading],[data-editorial-capture]");
    const title = element?.dataset.editorialHeading === "corner" || element?.hasAttribute("data-editorial-capture") ? element : element?.querySelector(styledTitle);
    if (title?.contains(captured.endContainer) && title.textContent.trim() === captured.toString().trim()) {
      const wrap = element.parentElement;
      const crystal = element.dataset.editorialHeading === "crystal";
      const layout = crystal && wrap?.tagName === "SECTION" && wrap.children.length === 1 &&
        compact(wrap.textContent) === compact(element.textContent) ? wrap : null;
      const stableContents = captured.cloneContents();
      if (crystal) {
        const titlePath = [];
        for (let current = captured.startContainer; current && current !== title; current = current.parentNode) {
          titlePath.unshift([...current.parentNode.childNodes].indexOf(current));
        }
        const cloneTitle = stableContents.querySelector(styledTitle);
        if (cloneTitle) {
          const selected = document.createRange();
          let current = cloneTitle;
          for (const index of titlePath) current = current.childNodes[index];
          selected.selectNodeContents(current);
          stableContents.replaceChildren(selected.cloneContents());
        }
      }
      previous = {element:layout || element,source:stableContents,value:captured.toString(),inline:crystal && !layout};
    }
  }
  if (applying || !editable?.isConnected || (!previous &&
      (!captured || (selectionOnly && captured.collapsed) || !editable.contains(captured.commonAncestorContainer)))) {
    return report(false,"请在公众号正文选中文字，再点击模板。");
  }
  const range = previous ? document.createRange() : captured.cloneRange();
  if (previous) range.selectNode(previous.element);
  const draft = {...template};
  const formatted = {};
  if (spacing && ["title","chapter"].includes(draft.kind)) formatted.spacing = headingSpacing(spacing);
  let source;
  if (!range.collapsed) {
    const contents = previous?.source || range.cloneContents();
    if (contents.querySelector("img,video,iframe,table,svg,canvas,object,audio,embed,hr,input,[contenteditable=false]")) {
      return report(false,"选区含有图片或其他嵌入内容，请单独选择文字。");
    }
    const decorations = contents.querySelectorAll("[data-editorial-decoration]");
    decorations.forEach(decoration => decoration.remove());
    const value = previous?.value || (decorations.length ? contents.textContent : range.toString());
    if (!value.trim() || value.length > 4000) {
      return report(false,"请选择 1–4000 字的正文。");
    }
    source = {source:contents,value};
    draft.label = "";
    draft.title = value;
    draft.body = "";
    draft.image = "";
    const content = formatSelection(contents).replace(/^(?:<br>)+|(?:<br>)+$/g,"").replace(/(?:<br>){3,}/g,"<br><br>");
    formatted.title = content;
    if (draft.kind === "code") {
      formatted.code = previous?.code ?? codeSelection(contents);
      source.code = formatted.code;
    }
    if (draft.kind === "numbered") {
      const lines = document.createElement("div");
      lines.innerHTML = content;
      for (const br of lines.querySelectorAll("br")) br.replaceWith("\n");
      formatted.items = lines.textContent.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      if (!formatted.items.length) return report(false,"请选中至少一行要编号的文字。");
    }
    if (!headingDesigns.has(draft.design) && !["divider","chapter","code"].includes(draft.kind) && (value.length > 44 || content.includes("<br>"))) {
      draft.title = "";
      draft.body = value;
      formatted.body = content;
    }
  }
  applying = true;
  try {
    const existingFace = previous?.element.matches(crystalFaceSelector) ? previous.element :
      previous?.element.querySelector(crystalFaceSelector);
    if (draft.design === "crystal" && existingFace && source) {
      const title = existingFace.querySelector(styledTitle);
      const parent = existingFace.parentElement;
      const layout = parent?.tagName === "SECTION" && parent.children.length === 1 &&
        compact(parent.textContent) === compact(existingFace.textContent) ? parent : null;
      if (title && compact(title.textContent) === compact(source.value)) {
        const stencil = document.createElement("template");
        stencil.innerHTML = renderTemplate(draft,layout ? {...formatted,spacing:undefined} : formatted,true);
        const nextFace = stencil.content.firstElementChild;
        nextFace.querySelector("[data-editorial-crystal-title]").replaceWith(title);
        existingFace.setAttribute("style",nextFace.getAttribute("style"));
        existingFace.replaceChildren(...nextFace.childNodes);
        ensureCrystalContrast(existingFace,draft.paper,draft.ink);
        if (layout) {
          layout.dataset.editorialCrystalLayout = "true";
          layout.style.backgroundColor = "transparent";
          layout.style.textAlign = "center";
          if (formatted.spacing) {
            layout.style.marginTop = formatted.spacing.top + "px";
            layout.style.marginBottom = formatted.spacing.bottom + "px";
          }
        }
        const element = layout || existingFace;
        captured = null;
        lastApplied = {...source,inline:!layout,element,text:element.textContent};
        notifyHeadingEdit(editable,"formatBlock");
        return report(true,"已更新冰晶渐变条，外层保持透明。");
      }
    }
    const startElement = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
    const paragraph = startElement?.closest("p,h1,h2,h3,h4,h5,h6");
    const existingCode = previous?.element?.tagName === "PRE" ? previous.element : startElement?.closest("pre");
    if (draft.kind === "code" && source && existingCode && compact(existingCode.textContent) === compact(source.value)) {
      const stencil = document.createElement("template");
      stencil.innerHTML = renderTemplate(draft,formatted);
      existingCode.setAttribute("style",stencil.content.firstElementChild.getAttribute("style"));
      existingCode.dataset.editorialCode = "true";
      captured = null;
      lastApplied = {...source,inline:false,element:existingCode,text:existingCode.textContent};
      notifyHeadingEdit(editable,"formatBlock");
      return report(true,"已应用「"+template.name+"」，保留现有代码内容。");
    }
    if (draft.kind === "chapter" && source) {
      formatted.number = [...editable.querySelectorAll(chapterDigits)].filter(node => range.comparePoint(node,0) < 0).length + 1;
    }
    editable.focus({preventScroll:true});
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    const candidates = "section,p,span,ol,pre";
    const before = new Set(editable.querySelectorAll(candidates));
    const selectedText = source ? compact(source.value) : "";
    const occurrences = () => selectedText ? compact(editable.textContent).split(selectedText).length - 1 : 0;
    const originalCount = occurrences();
    const inline = previous?.inline ?? Boolean(paragraph && paragraph.contains(range.endContainer) &&
      paragraph.textContent.trim() !== source?.value.trim());
    const keepLeadingBreak = inline && previous?.element.previousSibling?.nodeName === "BR";
    const keepTrailingBreak = inline && previous?.element.nextSibling?.nodeName === "BR";
    let html = inline && source && !headingDesigns.has(draft.design) && !["numbered","chapter","code"].includes(draft.kind)
      ? `<span${draft.kind === "title" ? ' data-editorial-heading="standard"' : ""} style="background-color:${draft.paper};color:${draft.ink};border-left:3px solid ${draft.accent};padding:2px 5px;font-weight:${draft.kind === "quote" ? "normal" : "bold"};${draft.kind === "title" ? "display:inline-block;max-width:100%;margin:"+(formatted.spacing?.top ?? 0)+"px 0 "+(formatted.spacing?.bottom ?? 0)+"px;" : ""}">${formatted.body ?? formatted.title}</span>`
      : renderTemplate(draft,formatted,inline);
    if (!previous && inline && paragraph && ["title","chapter"].includes(draft.kind)) {
      const left = document.createRange();
      left.selectNodeContents(paragraph);
      left.setEnd(range.startContainer,range.startOffset);
      const right = document.createRange();
      right.selectNodeContents(paragraph);
      right.setStart(range.endContainer,range.endOffset);
      if (left.toString().trim()) html = "<br>" + html;
      if (right.toString().trim()) html += "<br>";
    }
    if (!document.execCommand("insertHTML",false,html)) {
      return report(false,"当前编辑器未接受此次排版，请重新选择正文。");
    }
    if (selectedText && occurrences() < originalCount) {
      document.execCommand("undo");
      if (occurrences() < originalCount) {
        return report(false,"编辑器未保留原文，自动撤销未能确认恢复，请检查正文。");
      }
      return report(false,"编辑器未保留原文，已撤销本次排版。请重新选中文字后重试。");
    }
    captured = null;
    // Some editing engines normalize sections to styled paragraphs or spans.
    renumberChapters(editable);
    const inserted = source && [...editable.querySelectorAll(candidates)].find(element =>
      !before.has(element) && (element.style.backgroundColor || element.style.backgroundImage ||
        headingDesigns.has(element.dataset.editorialHeading) || element.matches(chapterSelector)) &&
        compact(element.querySelector(styledTitle + ",code")?.textContent ?? element.textContent) === compact(source.value));
    lastApplied = inserted && source ? {...source,inline,element:inserted,text:inserted.textContent} : null;
    if (inserted && (keepLeadingBreak || keepTrailingBreak)) {
      let restored = false;
      if (keepLeadingBreak && inserted.previousSibling?.nodeName !== "BR") {
        inserted.before(document.createElement("br"));
        restored = true;
      }
      if (keepTrailingBreak && inserted.nextSibling?.nodeName !== "BR") {
        inserted.after(document.createElement("br"));
        restored = true;
      }
      if (restored) notifyHeadingEdit(editable,"insertLineBreak");
    }
    if (draft.design === "crystal" && inserted) {
      const face = inserted.matches(crystalFaceSelector) ? inserted : inserted.querySelector(crystalFaceSelector);
      if (face) {
        ensureCrystalContrast(face,draft.paper,draft.ink);
        notifyHeadingEdit(editable,"formatBlock");
      }
    }
    if (source && !inserted) {
      document.execCommand("undo");
      const restored = occurrences() >= originalCount;
      return report(false,restored ? "编辑器未确认标题写入，已撤销本次操作并恢复原文。请重新选中标题再试。" : "编辑器未确认标题写入，已尝试撤销；请立即检查正文并用 Ctrl+Z 恢复。请重新选中标题再试。");
    }
    return report(true,"已应用「"+template.name+"」。可用 Ctrl+Z 撤销。");
  } catch {
    return report(false,"编辑器无法应用版式，请重新选择正文后重试。");
  } finally {
    setTimeout(() => { applying = false; },0);
  }
}

function refreshTemplates(personal = []) {
  availableTemplates = [...originals,...personal].filter(template =>
    Object.hasOwn(categories,template.kind) &&
    [template.ink,template.paper,template.accent].every(color => /^#[0-9a-f]{6}$/i.test(color))
  );
  dock?.update(availableTemplates);
}
document.addEventListener("selectionchange",trackSelection,editorEvents);
document.addEventListener("focusin",trackSelection,editorEvents);
document.addEventListener("pointerup",trackSelection,editorEvents);
document.addEventListener("keyup",trackSelection,editorEvents);
document.addEventListener("keydown",protectHeadingBoundary,{...editorEvents,capture:true});
document.addEventListener("input",event => {
  if (applying) return;
  const editor = articleEditor(event.target);
  if (editor?.querySelector(chapterDigits)) renumberChapters(editor);
},editorEvents);
document.addEventListener("pointerdown",event => {
  if (dock && event.composedPath().includes(dock.host)) return;
  captured = null;
  lastApplied = null;
  deleteTarget = articleEditor(event.target) ? headingAt(event.target) : null;
  if (deleteTarget) registerFrame();
},editorEvents);
void editorExtensionCall(() => chrome.runtime.onMessage.addListener((request,_sender,respond) => {
  if (editorSession.signal.aborted) return;
  if (request?.type === "editorial-read-selection-style") {
    respond({snapshot:selectionStyleSnapshot()});
    return;
  }
  if (["editorial-adjust-heading","editorial-trim-heading","editorial-heading-caret"].includes(request?.type)) {
    const result = editHeading(request);
    if (result) respond(result);
    return;
  }
  if (request?.type === "editorial-remove-heading") {
    const result = removeHeading();
    if (result) respond(result);
    return;
  }
  if (request?.type !== "editorial-apply-selection") return;
  if (!lastApplied && (!captured || captured.collapsed)) return;
  const template = availableTemplates.find(entry => entry.id === request.templateId);
  if (template) {
    const palette = Object.fromEntries(Object.keys(colors).flatMap(key =>
      /^#[0-9a-f]{6}$/i.test(request.palette?.[key]) ? [[key,request.palette[key]]] : []
    ));
    respond(apply({...template,...palette},true,request.spacing));
  }
}));
refreshTemplates();
editorExtensionCall(() => chrome.storage.local.get({editorialTemplates:[]})).then(result => {
  if (result && !editorSession.signal.aborted) refreshTemplates(result.editorialTemplates);
});
void editorExtensionCall(() => chrome.storage.onChanged.addListener((changes,area) => {
  if (!editorSession.signal.aborted && area === "local" && changes.editorialTemplates) refreshTemplates(changes.editorialTemplates.newValue);
}));

