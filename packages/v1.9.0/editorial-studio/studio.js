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
  if (template.design === "captured" && ["title","quote","callout"].includes(template.kind)) result.design = "captured";
  else if (template.kind === "title" && headingDesigns.has(template.design)) result.design = template.design;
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
  if (template.design === "captured") {
    const style = template.captureStyle ?? {};
    const bounded = (value,min,max,fallback) => Number.isFinite(value) ? Math.max(min,Math.min(max,Math.round(value))) : fallback;
    result.captureStyle = {
      fontSize:bounded(style.fontSize,12,40,20),
      paddingX:bounded(style.paddingX,0,36,10),
      paddingY:bounded(style.paddingY,0,24,6),
      borderWidth:bounded(style.borderWidth,0,8,0),
      radius:bounded(style.radius,0,24,0),
      lineHeight:Number.isFinite(style.lineHeight) ? Math.max(1.1,Math.min(2,style.lineHeight)) : 1.45,
      weight:style.weight === "normal" ? "normal" : "bold",
      italic:style.italic === true,
      align:["left","center","right"].includes(style.align) ? style.align : "center"
    };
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
const captureDialog = byId("capture-dialog");
let captureImage = null;
let cropBox = null;
let cropPointer = null;
let captureMetrics = {};
let captureImageScale = 1;
function captureCandidate() {
  return {kind:byId("capture-kind").value,design:"captured",name:byId("capture-name").value.trim()||"采集样式",label:"",
    title:byId("capture-text").value.trim()||"标题预览文字",body:"",image:"",imageAlt:"",
    ink:byId("capture-ink").value,paper:byId("capture-paper").value,accent:byId("capture-accent").value,
    captureStyle:{fontSize:byId("capture-size").valueAsNumber,paddingX:byId("capture-padding").valueAsNumber,
      paddingY:captureMetrics.paddingY??6,borderWidth:byId("capture-border").valueAsNumber,radius:captureMetrics.radius||0,lineHeight:captureMetrics.lineHeight||1.4,
      weight:byId("capture-weight").value,italic:captureMetrics.italic===true,align:byId("capture-align").value}};
}
function renderCapturePreview(){byId("capture-preview").innerHTML=renderTemplate(captureCandidate());}
function captureMessage(target,message,state="notice"){target.dataset.state=state;target.textContent=message;}
function switchCaptureTab(tab){const web=tab==="web";byId("capture-tab-web").setAttribute("aria-selected",String(web));byId("capture-tab-image").setAttribute("aria-selected",String(!web));byId("capture-web").hidden=!web;byId("capture-image").hidden=web;}
function fillCapture(style,text,name){
  captureMetrics={...style};
  byId("capture-name").value=name||"网页采集样式";byId("capture-text").value=(text||"标题预览文字").trim().slice(0,160);
  byId("capture-kind").value=style.kind||"title";
  byId("capture-ink").value=style.ink||"#263642";byId("capture-paper").value=style.paper||"#edf5ff";byId("capture-accent").value=style.accent||"#3d87ff";
  byId("capture-size").value=style.fontSize||20;byId("capture-padding").value=style.paddingX??10;byId("capture-border").value=style.borderWidth??1;
  byId("capture-align").value=style.align||"center";byId("capture-weight").value=style.weight||"bold";renderCapturePreview();
}
async function readSelectionStyle(){
  const statusLine=byId("web-capture-status");
  try{
    const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});if(tab?.id==null)throw Error("没有可读取的当前网页");
    const frames=await chrome.scripting.executeScript({target:{tabId:tab.id,allFrames:true},func:()=>{
      const selection=window.getSelection();if(!selection?.rangeCount||selection.isCollapsed)return null;
      const text=selection.toString().trim();if(!text)return null;
      const range=selection.getRangeAt(0);const start=range.startContainer.nodeType===Node.ELEMENT_NODE?range.startContainer:range.startContainer.parentElement;
      const path=[];for(let node=start;node&&node!==document.body;node=node.parentElement)path.push(node);
      const styles=path.map(node=>getComputedStyle(node));
      const hex=value=>{const m=value.match(/[\d.]+/g);if(!m||m.length<3)return null;return "#"+m.slice(0,3).map(x=>Math.max(0,Math.min(255,Math.round(Number(x)))).toString(16).padStart(2,"0")).join("");};
      const color=hex(getComputedStyle(start||range.commonAncestorContainer.parentElement).color)||"#263642";
      const paperValue=styles.map(style=>style.backgroundColor).find(value=>value&&!/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)/.test(value))||"rgb(255, 255, 255)";
      const borderStyle=styles.find(style=>parseFloat(style.borderTopWidth)>0&&style.borderTopStyle!=="none");
      const font=styles[0],block=styles.find(style=>style.display==="block"||style.display==="flex"||style.display==="grid")||styles.at(-1)||font;
      return {text:text.slice(0,160),ink:color,paper:hex(paperValue)||"#ffffff",accent:borderStyle?hex(borderStyle.borderTopColor)||color:color,
        fontSize:Math.max(12,Math.min(40,parseFloat(font.fontSize)||20)),
        paddingX:Math.max(0,Math.min(36,parseFloat(styles.find(style=>parseFloat(style.paddingLeft)>0)?.paddingLeft)||10)),
        borderWidth:Math.max(0,Math.min(8,parseFloat(borderStyle?.borderTopWidth)||0)),weight:parseInt(font.fontWeight,10)>=600?"bold":"normal",
        italic:font.fontStyle==="italic",lineHeight:parseFloat(font.lineHeight)/Math.max(1,parseFloat(font.fontSize)),
        align:["left","center","right"].includes(block.textAlign)?block.textAlign:"left"};
    }});
    const snapshot=frames.map(frame=>frame.result).find(result=>result?.text);if(!snapshot)throw Error("没有检测到选中文字。请先在网页中划选标题，再回来读取。");
    fillCapture(snapshot,snapshot.text,"网页采集·"+snapshot.text.slice(0,10));
    captureMessage(statusLine,"已读取「"+snapshot.text.slice(0,22)+(snapshot.text.length>22?"…":"")+"」的显示样式。可改色和字号后保存。","success");
  }catch(error){captureMessage(statusLine,error.message||"读取失败。请确认已选中文字并允许本扩展读取当前标签页。","notice");}
}
function drawCrop(){
  const canvas=byId("crop-canvas");if(!captureImage||!canvas.width)return;const ctx=canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(captureImage,0,0,canvas.width,canvas.height);if(!cropBox)return;
  ctx.fillStyle="rgba(15,30,21,.42)";ctx.fillRect(0,0,canvas.width,cropBox.y);ctx.fillRect(0,cropBox.y+cropBox.height,canvas.width,canvas.height-cropBox.y-cropBox.height);
  ctx.fillRect(0,cropBox.y,cropBox.x,cropBox.height);ctx.fillRect(cropBox.x+cropBox.width,cropBox.y,canvas.width-cropBox.x-cropBox.width,cropBox.height);
  ctx.strokeStyle="#168653";ctx.lineWidth=Math.max(2,canvas.width/700);ctx.strokeRect(cropBox.x,cropBox.y,cropBox.width,cropBox.height);
}
async function loadCaptureImage(file){
  const statusLine=byId("image-capture-status");
  try{
    if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error("请选择 PNG、JPG 或 WebP 图片。");if(file.size>12*1024*1024)throw Error("截图需小于 12 MB。");
    const url=URL.createObjectURL(file),image=new Image();
    image.onload=()=>{URL.revokeObjectURL(url);if(image.naturalWidth*image.naturalHeight>30000000){captureMessage(statusLine,"截图像素过多，请先缩小到 3000 万像素以内。","notice");return;}const scale=Math.min(1,1500/image.naturalWidth,1000/image.naturalHeight),canvas=byId("crop-canvas");
      canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);captureImage=image;captureImageScale=scale;cropBox={x:0,y:0,width:canvas.width,height:canvas.height};
      byId("crop-stage").hidden=false;byId("analyze-crop").hidden=false;drawCrop();captureMessage(statusLine,"截图已载入。拖动框选一个样式区域，再分析。","success");};
    image.onerror=()=>{URL.revokeObjectURL(url);captureMessage(statusLine,"图片无法读取，请换一张 PNG、JPG 或 WebP。","notice");};image.src=url;
  }catch(error){captureMessage(statusLine,error.message,"notice");}
}
function canvasPoint(event){const canvas=byId("crop-canvas"),rect=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(canvas.width,(event.clientX-rect.left)*canvas.width/rect.width)),y:Math.max(0,Math.min(canvas.height,(event.clientY-rect.top)*canvas.height/rect.height))};}
function analyzeCrop(){
  if(!cropBox||cropBox.width<8||cropBox.height<8){captureMessage(byId("image-capture-status"),"请先拖动框选一个较大的样式区域。","notice");return;}
  const canvas=byId("crop-canvas"),x=Math.round(cropBox.x),y=Math.round(cropBox.y),w=Math.max(1,Math.round(cropBox.width)),h=Math.max(1,Math.round(cropBox.height));
  const sourceX=Math.round(x/captureImageScale),sourceY=Math.round(y/captureImageScale),sourceW=Math.max(1,Math.min(captureImage.naturalWidth-sourceX,Math.round(w/captureImageScale))),sourceH=Math.max(1,Math.min(captureImage.naturalHeight-sourceY,Math.round(h/captureImageScale)));
  const sampleCanvas=document.createElement("canvas");sampleCanvas.width=w;sampleCanvas.height=h;const sampleContext=sampleCanvas.getContext("2d",{willReadFrequently:true});sampleContext.drawImage(captureImage,sourceX,sourceY,sourceW,sourceH,0,0,w,h);
  const pixels=sampleContext.getImageData(0,0,w,h).data,step=Math.max(1,Math.floor(Math.sqrt(w*h/90000))),edge=new Map(),all=new Map(),saturated=new Map(),dark=new Map();
  const add=(map,r,g,b)=>{const key=[r,g,b].map(v=>Math.round(v/16)*16).join(",");map.set(key,(map.get(key)||0)+1);};
  for(let py=0;py<h;py+=step)for(let px=0;px<w;px+=step){const i=(py*w+px)*4;if(pixels[i+3]<180)continue;const r=pixels[i],g=pixels[i+1],b=pixels[i+2];add(all,r,g,b);
    if(px<w*.12||px>w*.88||py<h*.12||py>h*.88)add(edge,r,g,b);const max=Math.max(r,g,b),min=Math.min(r,g,b),lum=.2126*r+.7152*g+.0722*b;
    if(max-min>45&&lum>35&&lum<235)add(saturated,r,g,b);if(lum<170)add(dark,r,g,b);}
  const pick=(map,fallback)=>{const entry=[...map.entries()].sort((a,b)=>b[1]-a[1])[0];return entry?"#"+entry[0].split(",").map(v=>Math.max(0,Math.min(255,Number(v))).toString(16).padStart(2,"0")).join(""):fallback;};
  const paper=pick(edge,pick(all,"#edf5ff")),ink=pick(dark,"#263642"),accent=pick(saturated,"#3d87ff"),fontSize=Math.max(12,Math.min(40,Math.round(Math.min(w,h)*.42)));
  fillCapture({paper,ink,accent,fontSize,paddingX:Math.max(4,Math.round(fontSize*.55)),borderWidth:2,align:"center"},byId("capture-text").value,"截图采集样式");
  captureMessage(byId("image-capture-status"),"已估算底色、文字色和强调色；请在预览中微调。截图只在本机处理。","success");
}
function saveCapturedTemplate(){
  try{const entry=newPersonal(captureCandidate());activeFilter="personal";byId("search").value="";
    replacePersonal(current=>[...current,entry]).then(()=>{select(entry);captureDialog.close();status("已保存「"+entry.name+"」到我的模板，可立即使用。");}).catch(error=>status(error.message));
  }catch(error){captureMessage(byId("web-capture-status"),error.message,"notice");}
}
byId("capture-style").addEventListener("click",()=>{fillCapture({paper:"#edf5ff",ink:"#263642",accent:"#3d87ff",fontSize:20,paddingX:10,borderWidth:2,align:"center"},"标题预览文字","新采集样式");switchCaptureTab("web");captureDialog.showModal();});
byId("capture-close").addEventListener("click",()=>captureDialog.close());
byId("capture-tab-web").addEventListener("click",()=>switchCaptureTab("web"));byId("capture-tab-image").addEventListener("click",()=>switchCaptureTab("image"));
byId("read-web-style").addEventListener("click",readSelectionStyle);
byId("capture-file").addEventListener("change",event=>{loadCaptureImage(event.target.files[0]);event.target.value="";});
byId("image-drop-zone").addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();byId("capture-file").click();}});
byId("image-drop-zone").addEventListener("dragover",event=>{event.preventDefault();byId("image-drop-zone").classList.add("dragging");});
byId("image-drop-zone").addEventListener("dragleave",()=>byId("image-drop-zone").classList.remove("dragging"));
byId("image-drop-zone").addEventListener("drop",event=>{event.preventDefault();byId("image-drop-zone").classList.remove("dragging");loadCaptureImage(event.dataTransfer.files[0]);});
captureDialog.addEventListener("paste",event=>{const item=[...(event.clipboardData?.items||[])].find(entry=>entry.type.startsWith("image/"));if(item){event.preventDefault();loadCaptureImage(item.getAsFile());switchCaptureTab("image");}});
byId("crop-canvas").addEventListener("pointerdown",event=>{if(!captureImage)return;const p=canvasPoint(event);cropPointer=p;cropBox={x:p.x,y:p.y,width:1,height:1};event.currentTarget.setPointerCapture(event.pointerId);drawCrop();});
byId("crop-canvas").addEventListener("pointermove",event=>{if(!cropPointer)return;const p=canvasPoint(event);cropBox={x:Math.min(p.x,cropPointer.x),y:Math.min(p.y,cropPointer.y),width:Math.abs(p.x-cropPointer.x),height:Math.abs(p.y-cropPointer.y)};drawCrop();});
byId("crop-canvas").addEventListener("pointerup",()=>{cropPointer=null;});byId("crop-canvas").addEventListener("pointercancel",()=>{cropPointer=null;});
byId("analyze-crop").addEventListener("click",analyzeCrop);byId("save-captured").addEventListener("click",saveCapturedTemplate);
for(const input of captureDialog.querySelectorAll("#capture-name,#capture-text,#capture-ink,#capture-paper,#capture-accent,#capture-size,#capture-padding,#capture-border,#capture-align,#capture-weight,#capture-kind"))input.addEventListener("input",renderCapturePreview);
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
