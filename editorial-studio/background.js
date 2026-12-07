chrome.sidePanel.setPanelBehavior({openPanelOnActionClick: true}).catch(console.error);

chrome.runtime.onMessage.addListener((request,sender,respond) => {
  if (request?.type === "editorial-selection" && sender.tab?.id != null) {
    chrome.storage.session.set({[`editor-frame-${sender.tab.id}`]:sender.frameId}).then(() => respond(true),() => respond(false));
    return true;
  }
  const library = sender.url?.split(/[?#]/,1)[0] === chrome.runtime.getURL("index.html");
  const dock = sender.frameId === 0 && sender.tab?.id != null && sender.origin === "https://mp.weixin.qq.com";
  if (request?.type === "editorial-read-selection-style" && sender.id === chrome.runtime.id && library) {
    (async () => {
      const [tab] = await chrome.tabs.query({active:true,lastFocusedWindow:true});
      if (tab?.id == null) return {snapshot:null};
      const key = `editor-frame-${tab.id}`;
      const frames = await chrome.storage.session.get(key);
      if (frames[key] == null) return {snapshot:null};
      const result = await chrome.tabs.sendMessage(tab.id,{type:"editorial-read-selection-style"},{frameId:frames[key]}).catch(() => null);
      return {snapshot:result?.snapshot?.text ? result.snapshot : null};
    })().then(respond,() => respond({snapshot:null}));
    return true;
  }
  const actions = {"editorial-apply":"editorial-apply-selection","editorial-remove":"editorial-remove-heading",
    "editorial-spacing":"editorial-adjust-heading","editorial-trim":"editorial-trim-heading","editorial-caret":"editorial-heading-caret"};
  if (Object.hasOwn(actions,request?.type) && sender.id === chrome.runtime.id && (library || dock)) {
    (async () => {
      const [tab] = dock ? [sender.tab] : await chrome.tabs.query({active:true,lastFocusedWindow:true});
      if (tab?.id == null) return {applied:false};
      const key = `editor-frame-${tab.id}`;
      const frames = await chrome.storage.session.get(key);
      const message = {type:actions[request.type],templateId:request.templateId,palette:request.palette,spacing:request.spacing,side:request.side};
      if (frames[key] != null) {
        const result = await chrome.tabs.sendMessage(tab.id,message,{frameId:frames[key]}).catch(() => null);
        if (result) return result;
      }
      return await chrome.tabs.sendMessage(tab.id,message) ||
        {applied:false,message:request.type === "editorial-apply" ? "请先选中正文文字，再点击模板。" : "请先点击正文中要处理的标题或空框。"};
    })().then(respond,() => respond({applied:false,message:"未连接到公众号编辑器。请刷新公众号页面后重试。"}));
    return true;
  }
});
chrome.tabs.onRemoved.addListener(tabId => chrome.storage.session.remove(`editor-frame-${tabId}`));
