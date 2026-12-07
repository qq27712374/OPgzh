const categories = {title:"标题", chapter:"标题编号", code:"代码块", numbered:"有序列表", quote:"引文", divider:"分隔线", card:"图文卡片", cover:"长文开篇", callout:"重点提示"};
const originals = [
  ["cover","山岚刊首","FIELD NOTES","在变化中建立秩序","观察、判断与行动，构成一篇长文的起点。","#183e33","#f0f3e9","#658975"],
  ["cover","夜航专刊","AFTER DARK","城市入夜之后","在灯光和人群之间，记录白天容易错过的细节。","#f1f1ff","#171a32","#a4a9ef"],
  ["title","北陆棱镜","PERSPECTIVES","重新理解效率","从日常工作里发现值得改变的细节。","#242a58","#eeeffb","#6872b3"],
  ["title","建筑评论","BUILT ENVIRONMENT","空间如何改变日常","从一座建筑出发，讨论人与环境的关系。","#403930","#f4eee5","#8d674b"],
  ["title","新知蓝图","RESEARCH BRIEF","我们从数据中看到了什么","研究范围、主要发现与后续问题。","#133a60","#eaf3fa","#3e80ab"],
  ["quote","暖陶引文","NOTEBOOK","“好问题值得多停留一会儿。”","编辑手记","#5b3028","#fff1e9","#a75b4d"],
  ["quote","琥珀札记","IN CONVERSATION","“把问题说清楚，合作才真正开始。”","访谈节选","#533819","#fcf4dc","#946a2b"],
  ["divider","经纬分章","","下一章","","#345b55","#ffffff","#88aba2"],
  ["divider","银幕幕间","","INTERLUDE","","#514d68","#ffffff","#a9a4be"],
  ["card","静水观察","INSIGHT","从一条具体线索开始","一段简洁的说明，可以让读者迅速了解这部分内容的来由。","#164245","#e8f3f1","#468882"],
  ["card","绯色展签","FEATURE","本期作品","用一段短文字介绍创作背景、作品细节或值得留意的地方。","#582f48","#f8eef3","#9d6182"],
  ["callout","信号琥珀","TAKEAWAY","值得记下的一点","把文章里最重要的一条结论放在这里。","#523916","#fff5d9","#9f6c1b"],
  ["callout","雪松行动卡","NEXT STEP","从一次小尝试开始","写下读者阅读后可以立即完成的一个动作。","#234636","#edf4e8","#62836a"],
  ["cover","白瓷专访","THE INTERVIEW","在专业之外","关于工作、选择，以及那些很少谈起的时刻。","#352f39","#f8f3ec","#9c7082"],
  ["title","蓝色折角框","","投票与当选规则","","#263642","#edf5ff","#3d87ff","corner"],
  ["title","冰晶渐变条","","多元主责格局下的高校、院所与企业机会","","#ffffff","#1976ff","#62cdf7","crystal"],
  ["numbered","青绿编号列表","","文章要点","明确主题与范围\n整理主要论据\n归纳结论与下一步行动","#1c3a2e","#edf7f0","#0c8551"],
  ["chapter","黑斜体蓝点编号","","实测：鹦鹉骑自行车\n黄仁勋听证会动画，表现如何？","","#181818","#ffffff","#00aadb","dot"],
  ["chapter","橙色斜线编号","","从深圳到合肥，一个硬件“老兵”的破釜沉舟","","#ef501c","#fff0eb","#ff542e","slash"],
  ["title","炭黑刊签","","争议的焦点在哪里","","#f8fafc","#202825","#a4dfbd","blacktab"],
  ["title","墨蓝深读","","回到问题的起点","","#153756","#edf5fc","#286da0","deepread"],
  ["title","青绿引线","","先看三条关键证据","","#154b37","#eaf7ef","#138959","greenrule"],
  ["title","晨金划线","","为什么说转折已经发生","","#3d2a12","#fff4d4","#d39437","goldline"],
  ["title","赤陶聚焦","","最值得关注的一个变化","","#6e2d20","#fff1eb","#bf6048","terracotta"],
  ["title","紫灰对读","","同一份数据，两种解释","","#493868","#f3eff9","#9764bf","lilac"],
  ["title","象牙衬线","","在不确定中寻找答案","","#493c2f","#f7f1e5","#927454","ivory"],
  ["title","石墨细框","","答案藏在这些细节里","","#303740","#f4f6f8","#647788","graphite"],
  ["title","琥珀短签","","先说最重要的一点","","#493311","#fff6e4","#c98d34","amber"],
  ["title","雾海双线","","从趋势看到下一步","","#174950","#eaf6f6","#438d93","mist"],
  ["code","午夜控制台","","代码示例","function greet(name) {\n  return 'Hello, ' + name;\n}","#e5f3eb","#172523","#5cce9a","terminal"],
  ["code","雪白技术稿","","代码示例","function greet(name) {\n  return 'Hello, ' + name;\n}","#24364a","#f3f7fb","#6088b0","paper"],
  ["code","薄荷文档","","代码示例","function greet(name) {\n  return 'Hello, ' + name;\n}","#143d31","#eaf7f0","#159268","mint"],
  ["code","琥珀命令卡","","代码示例","function greet(name) {\n  return 'Hello, ' + name;\n}","#4a3620","#fff5e4","#c48531","amber-code"]
].map(([kind,name,label,title,body,ink,paper,accent,design],index) => ({
  id:"original-"+index,kind,name,label,title,body,ink,paper,accent,image:"",imageAlt:"",...(design && {design})
}));
const editorialHeadingStyles = {
  blacktab: t => `padding:8px 16px;border-radius:3px 12px 3px 3px;border-left:4px solid ${t.accent};`,
  deepread: t => `width:100%;padding:8px 13px;border-top:3px solid ${t.accent};border-right:1px solid ${t.accent};`,
  greenrule: t => `width:100%;padding:7px 14px;border-left:5px solid ${t.accent};border-radius:0 10px 10px 0;`,
  goldline: t => `padding:4px 8px;border-bottom:5px solid ${t.accent};background-image:linear-gradient(transparent 32%,${t.paper} 32%);background-color:transparent;`,
  terracotta: t => `padding:8px 14px;border-left:7px double ${t.accent};border-right:1px solid ${t.accent};`,
  lilac: t => `padding:8px 15px;border-radius:9px;border-top:1px solid ${t.accent};box-shadow:3px 3px 0 ${t.accent};`,
  ivory: t => `width:100%;padding:9px 15px;text-align:center;border-top:1px solid ${t.accent};border-bottom:1px solid ${t.accent};font-family:Georgia,"Songti SC",SimSun,serif;`,
  graphite: t => `padding:7px 13px;border:1px solid ${t.accent};border-radius:3px;letter-spacing:.025em;`,
  amber: t => `padding:7px 16px;border-radius:16px 4px 16px 4px;box-shadow:inset 0 -2px 0 ${t.accent};`,
  mist: t => `width:100%;padding:8px 14px;text-align:center;border-bottom:4px double ${t.accent};`
};
const headingDesigns = new Set(["corner","crystal","captured",...Object.keys(editorialHeadingStyles)]);
const codeDesigns = new Set(["terminal","paper","mint","amber-code"]);
const chapterDesigns = new Set(["dot","slash"]);
const chapterNumber = number => String(number).padStart(2,"0");
const favoritePrefix = "editorialFavorite:";
const favoriteKey = id => favoritePrefix + id;
function templateFavorites(storage) {
  return new Set(Object.keys(storage).filter(key => key.startsWith(favoritePrefix) && storage[key] === true)
    .map(key => key.slice(favoritePrefix.length)));
}
function classifyCapturePixels(pixels,width,height) {
  const all=new Map(),edge=new Map(),saturated=new Map(),dark=new Map(),light=new Map();
  const add=(map,r,g,b)=>{const key=[r,g,b].map(value=>Math.min(255,Math.round(value/16)*16)).join(",");map.set(key,(map.get(key)||0)+1);};
  let total=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4;if(pixels[i+3]<180)continue;
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b),lum=.2126*r+.7152*g+.0722*b;
    add(all,r,g,b);total++;
    if(x<width*.12||x>width*.88||y<height*.12||y>height*.88)add(edge,r,g,b);
    if(max-min>45&&lum>35&&lum<235)add(saturated,r,g,b);
    if(lum<170)add(dark,r,g,b);if(lum>205)add(light,r,g,b);
  }
  const ranked=map=>[...map.entries()].sort((a,b)=>b[1]-a[1]);
  const toHex=key=>"#"+key.split(",").map(value=>Math.max(0,Math.min(255,Number(value))).toString(16).padStart(2,"0")).join("");
  const vivid=ranked(saturated),majorVivid=vivid[0];
  let paperEntry=ranked(edge)[0]||ranked(all)[0];
  if(majorVivid&&majorVivid[1]/Math.max(1,total)>=.18)paperEntry=majorVivid;
  const paper=paperEntry?toHex(paperEntry[0]):"#edf5ff";
  const paperRgb=paper.match(/[0-9a-f]{2}/gi).map(value=>parseInt(value,16));
  const paperLum=.2126*paperRgb[0]+.7152*paperRgb[1]+.0722*paperRgb[2];
  const inkEntry=ranked(paperLum<150?light:dark)[0]||ranked(paperLum<150?dark:light)[0];
  const accentEntry=vivid.find(([key])=>!paperEntry||key!==paperEntry[0]);
  const accent=accentEntry?toHex(accentEntry[0]):(paperLum<150?"#62cdf7":"#3d87ff");
  return {paper,ink:inkEntry?toHex(inkEntry[0]):(paperLum<150?"#ffffff":"#263642"),accent,
    fontSize:Math.max(12,Math.min(40,Math.round(height*.28)))};
}
function updateFavoriteSet(favorites,changes) {
  let changed = false;
  for (const [key,change] of Object.entries(changes)) {
    if (!key.startsWith(favoritePrefix)) continue;
    const id = key.slice(favoritePrefix.length);
    const next = change.newValue === true;
    if (favorites.has(id) === next) continue;
    if (next) favorites.add(id);
    else favorites.delete(id);
    changed = true;
  }
  return changed;
}
function favoriteButton(template, isFavorite, onToggle) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "favorite";
  button.dataset.favoriteId = template.id;
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.75 5.6 6.18.9-4.47 4.36 1.06 6.15L12 17.1l-5.52 2.9 1.06-6.15-4.47-4.36 6.18-.9Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/></svg>';
  syncFavoriteButton(button,template,isFavorite);
  button.addEventListener("click",() => onToggle(template));
  return button;
}
function syncFavoriteButton(button,template,isFavorite) {
  button.setAttribute("aria-pressed",String(isFavorite));
  const label = isFavorite ? "取消收藏" : "收藏";
  button.setAttribute("aria-label",label + "「" + template.name + "」");
  button.title = label;
}
function headingSpacing(spacing) {
  function pixels(value,fallback) {
    return typeof value === "number" && Number.isFinite(value) ? Math.min(80,Math.max(0,Math.round(value))) : fallback;
  }
  return {top:pixels(spacing?.top,12),bottom:pixels(spacing?.bottom,12)};
}

const editableFields = {
  name:40,label:48,title:160,body:4000,image:2000,imageAlt:160
};
const colors = {ink:"文字",paper:"背景",accent:"强调"};
const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
})[char]);
const richText = value => escapeHtml(value).replace(/\r\n?|\n/g,"<br>");
function imageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}
function renderHeading(t, content, inline, spacing) {
  if (Object.hasOwn(editorialHeadingStyles,t.design)) {
    const margin = `${spacing?.top ?? 12}px 0 ${spacing?.bottom ?? 12}px`;
    return `<span data-editorial-heading="${t.design}" style="display:inline-block;vertical-align:middle;box-sizing:border-box;max-width:100%;margin:${margin};white-space:normal;overflow-wrap:anywhere;word-break:break-word;font:800 20px/1.48 -apple-system,BlinkMacSystemFont,Microsoft YaHei,sans-serif;color:${t.ink};background-color:${t.paper};${editorialHeadingStyles[t.design](t)}">${content}</span>`;
  }
  const frame = `display:inline-block;box-sizing:border-box;max-width:100%;min-width:0;vertical-align:middle;text-align:center;white-space:normal;overflow-wrap:anywhere;word-break:break-word;color:${t.ink};font-size:${t.design === "corner" ? 18 : 22}px;font-weight:800;line-height:1.4;font-family:-apple-system,BlinkMacSystemFont,Microsoft YaHei,sans-serif;`;
  const margin = inline && spacing ? `margin:${spacing.top}px 0 ${spacing.bottom}px;` : "";
  let treatment;
  if (t.design === "corner") {
    const accents = `background-image:linear-gradient(${t.accent},${t.accent}),linear-gradient(${t.accent},${t.accent}),linear-gradient(${t.accent},${t.accent}),linear-gradient(${t.accent},${t.accent});background-position:left top,left top,right bottom,right bottom;background-size:28px 5px,5px 20px,82px 5px,5px 26px;background-repeat:no-repeat;background-origin:border-box;`;
    const face = `padding:5px 12px;background-color:${t.paper};border:5px solid #d4e6ff;border-right:3px solid ${t.accent};border-bottom:3px solid ${t.accent};${accents}`;
    treatment = `<span data-editorial-heading="corner" style="${frame}${margin}${face}">${content}</span>`;
  } else {
    const face = `box-sizing:border-box;width:fit-content;max-width:100%;padding:8px 28px;background-color:${t.paper};background-image:linear-gradient(100deg,${t.paper},${t.accent}),radial-gradient(circle at 5% 92%,#d8f7ff 0 2px,transparent 3px),radial-gradient(circle at 95% 8%,#e7fbff 0 3px,transparent 4px);border-right:2px solid ${t.accent};border-bottom:2px solid ${t.accent};box-shadow:3px 3px 0 #fff,5px 5px 0 ${t.accent};`;
    const title = `<span data-editorial-crystal-title="true" style="color:#173a59;-webkit-text-fill-color:#fff;">${content}</span>`;
    treatment = `<span data-editorial-heading="crystal" style="${frame}${margin}${face}">${title}</span>`;
  }
  if (inline) return treatment;
  return `<section${t.design === "crystal" ? ' data-editorial-crystal-layout="true"' : ""} style="box-sizing:border-box;max-width:100%;padding:${spacing ? "0 26px" : "9px 26px 12px"};margin:${spacing?.top ?? 24}px 0 ${spacing?.bottom ?? 24}px;text-align:center;line-height:1.4;background-color:transparent;">${treatment}</section>`;
}
function renderCapturedBlock(t,content,inline,spacing) {
  const capture=t.captureStyle ?? {};
  const size=Number.isFinite(capture.fontSize)?Math.max(12,Math.min(40,capture.fontSize)):20;
  const paddingX=Number.isFinite(capture.paddingX)?Math.max(0,Math.min(36,capture.paddingX)):10;
  const paddingY=Number.isFinite(capture.paddingY)?Math.max(0,Math.min(24,capture.paddingY)):6;
  const borderWidth=Number.isFinite(capture.borderWidth)?Math.max(0,Math.min(8,capture.borderWidth)):0;
  const radius=Number.isFinite(capture.radius)?Math.max(0,Math.min(24,capture.radius)):0;
  const weight=capture.weight==="normal"?500:750;
  const align=["left","center","right"].includes(capture.align)?capture.align:"center";
  const lineHeight=Number.isFinite(capture.lineHeight)?Math.max(1.1,Math.min(2,capture.lineHeight)):1.45;
  const margin=inline&&spacing?`${spacing.top}px 0 ${spacing.bottom}px`:"0";
  const style=`box-sizing:border-box;max-width:100%;margin:${margin};padding:${paddingY}px ${paddingX}px;overflow-wrap:anywhere;word-break:break-word;white-space:normal;text-align:${align};font-family:-apple-system,BlinkMacSystemFont,Microsoft YaHei,sans-serif;font-size:${size}px;font-weight:${weight};font-style:${capture.italic?"italic":"normal"};line-height:${lineHeight};color:${t.ink};background-color:${t.paper};border:${borderWidth}px solid ${t.accent};border-radius:${radius}px;`;
  if(t.kind==="title") {
    const heading=`<span data-editorial-heading="captured" style="display:inline-block;${style}">${content}</span>`;
    return inline?heading:`<section style="box-sizing:border-box;max-width:100%;padding:8px 18px;margin:${spacing?.top??12}px 0 ${spacing?.bottom??12}px;text-align:${align};line-height:1.4;background-color:transparent;">${heading}</section>`;
  }
  if(inline) return `<span data-editorial-capture="true" style="display:inline-block;${style}">${content}</span>`;
  return `<section data-editorial-capture="true" style="display:block;width:100%;${style}">${content}</section>`;
}
function renderThumbnail(template) {
  return renderTemplate({
    ...template,
    image:"",
    label:"",
    title:headingDesigns.has(template.design) || template.kind === "chapter" ? template.title : template.name,
    body:template.kind === "code" ? "function greet(name) {\n  return name;\n}" : template.kind === "numbered" ? "文章要点\n下一项" : ""
  });
}
function renderTemplate(t, formatted = {}, inline = false) {
  const spacing = formatted.spacing;
  if (t.design === "captured") return renderCapturedBlock(t,formatted.title ?? richText(t.title),inline,spacing);
  if (headingDesigns.has(t.design)) return renderHeading(t,formatted.title ?? richText(t.title),inline,spacing);
  if (t.kind === "code") {
    const edges = {
      terminal:`border-top:4px solid ${t.accent};border-radius:10px;`,
      paper:`border:1px solid ${t.accent};border-radius:6px;`,
      mint:`border-left:4px solid ${t.accent};border-radius:0 7px 7px 0;`,
      "amber-code":`border-bottom:3px solid ${t.accent};border-radius:7px;`
    };
    const label = t.label ? `<span style="display:inline-block;font-weight:700;margin-bottom:4px;">${escapeHtml(t.label)}</span><br>` : "";
    return `<pre data-editorial-code="true" style="box-sizing:border-box;max-width:100%;margin:12px 0;padding:11px 14px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;tab-size:4;font:14px/1.55 ui-monospace,Consolas,monospace;background-color:${t.paper};color:${t.ink};${edges[t.design] ?? edges.paper}">${label}<code style="font:inherit;white-space:inherit;">${escapeHtml(formatted.code ?? t.body)}</code></pre>`;
  }
  if (t.kind === "chapter") {
    const content = formatted.title ?? richText(t.title);
    const numeral = `<span data-editorial-chapter-number="true">${chapterNumber(formatted.number ?? 1)}</span>`;
    const common = `box-sizing:border-box;display:inline-block;width:100%;max-width:100%;margin:${spacing?.top ?? 18}px 0 ${spacing?.bottom ?? 18}px;overflow-wrap:anywhere;white-space:normal;vertical-align:top;`;
    const caption = `color:${t.ink};font-size:21px;font-weight:800;line-height:1.52;`;
    if (t.design === "slash") {
      return `<span data-editorial-chapter="true" style="${common}text-align:left;"><span style="box-sizing:border-box;display:inline-block;width:100%;margin:0 0 10px;padding:0 0 9px;border-bottom:2px solid ${t.paper};background-image:linear-gradient(100deg,${t.paper},transparent 44%);color:${t.accent};font-family:Arial,sans-serif;font-size:62px;font-weight:800;line-height:1.08;"><span style="display:inline-block;margin-right:15px;font-size:28px;font-style:italic;vertical-align:top;">//</span>${numeral}</span><br><span data-editorial-chapter-title="true" style="${caption}">${content}</span></span>`;
    }
    return `<span data-editorial-chapter="true" style="${common}text-align:center;"><span style="display:inline-block;margin:0 0 8px;color:${t.ink};font-family:Arial,sans-serif;font-size:52px;font-style:italic;font-weight:800;line-height:1.1;">${numeral}<span style="color:${t.accent};">.</span></span><br><span data-editorial-chapter-title="true" style="${caption}">${content}</span></span>`;
  }
  if (t.kind === "numbered") {
    const items = formatted.items ?? (t.body.trim() || t.title).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const rows = items.map(text => `<li style="padding-left:3px;margin:4px 0;overflow-wrap:anywhere;">${escapeHtml(text)}</li>`).join("");
    return `<ol data-editorial-numbered="true" style="box-sizing:border-box;margin:12px 0;padding:11px 12px 11px 38px;background-color:${t.paper};color:${t.ink};border-left:4px solid ${t.accent};border-radius:7px;list-style:decimal outside;font:15px/1.75 -apple-system,BlinkMacSystemFont,Microsoft YaHei,sans-serif;">${rows}</ol>`;
  }
  const {ink,paper,accent,kind} = t;
  const label = t.label ? `<p style="margin:0 0 12px;font-size:11px;font-weight:bold;letter-spacing:2px;line-height:1.5;">${richText(t.label)}</p>` : "";
  const body = t.body ? `<p style="margin:${t.title ? "12px" : "0"} 0 0;font-size:14px;line-height:1.85;">${formatted.body ?? richText(t.body)}</p>` : "";
  const title = (size, serif = false) => t.title ? `<p style="margin:0;font-size:${size}px;font-weight:bold;line-height:1.4;${serif ? "font-family:Georgia,Songti SC,SimSun,serif;" : ""}">${formatted.title ?? richText(t.title)}</p>` : "";
  const rule = `<p style="margin:0 0 14px;width:36px;border-top:3px solid ${accent};font-size:1px;">&nbsp;</p>`;
  const image = kind === "card" && imageUrl(t.image) ? `<p style="margin:0 0 14px;"><img src="${escapeHtml(imageUrl(t.image))}" alt="${escapeHtml(t.imageAlt)}" style="display:block;width:100%;max-width:100%;height:auto;"></p>` : "";
  let layout;
  switch (kind) {
    case "cover":
      layout = `<section style="padding:24px 18px;border:1px solid ${accent};">${label}${rule}${title(27,true)}${body}</section>`;
      break;
    case "title":
      layout = `<section style="padding:2px 0 3px 15px;border-left:5px solid ${accent};">${label}${title(23)}${body}</section>`;
      break;
    case "quote":
      layout = `<section style="padding:8px 12px;text-align:center;border-top:1px solid ${accent};border-bottom:1px solid ${accent};">${label}${title(21,true)}${body}</section>`;
      break;
    case "divider":
      layout = `<section style="text-align:center;border-top:1px solid ${accent};border-bottom:1px solid ${accent};padding:7px 0;">${title(13,true)}</section>`;
      break;
    case "card":
      layout = `<section style="border-bottom:3px solid ${accent};padding:0 0 13px;">${image}${label}${title(21)}${body}</section>`;
      break;
    case "callout":
      layout = `<section style="padding:0 0 0 13px;border-left:3px solid ${accent};">${label}${title(18)}${body}</section>`;
      break;
  }
  const depth = kind === "cover" || kind === "card" ? `border-bottom:5px solid ${accent};` : "";
  return `<section${kind === "title" ? ' data-editorial-heading="standard"' : ""} style="margin:${kind === "title" && spacing ? spacing.top+"px 0 "+spacing.bottom+"px" : "14px 0"};padding:${kind === "divider" ? "9px 18px" : "14px"};background-color:${paper};color:${ink};${depth}font-family:-apple-system,BlinkMacSystemFont,Microsoft YaHei,sans-serif;overflow-wrap:break-word;">${layout}</section>`;
}
