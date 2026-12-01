(function(){
  const CODES = ["BIBLEBOOK2026"];
  const BUY_LINK = "https://payhip.com/b/t4QU2";
  const FREE = 3;

  function unlocked(){
    try { return localStorage.getItem("cw_unlocked") === "yes"; }
    catch(e){ return false; }
  }
  function T(){
    return (typeof LOCK_UI!=="undefined" && (LOCK_UI[lang]||LOCK_UI.af)) || {
      badge:"Locked", title:"Unlock all the stories",
      body:"Lessons 1–3 are free. Lessons 4–62 need an access code, or you can get full access.",
      label:"Access code", ph:"Enter your code", open:"Unlock", buy:"Get full access", close:"Close",
      bad:"That code didn't work. Please check it and try again.",
      ok:"Unlocked! Enjoy all the stories 🎉"
    };
  }
  const attr=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");

  let active=null;
  let lockTimer=0;
  function clearLockTimer(){ if(lockTimer){ clearTimeout(lockTimer); lockTimer=0; } }
  window.cwDismissLock=function(){
    clearLockTimer();
    if(active) active.dead=true;
    active=null;
    const ov=document.getElementById("lockOv");
    if(ov) ov.remove();
  };

  function ask(i, fn){
    cwDismissLock();
    const session={dead:false};
    active=session;
    const t=T();
    const ov=document.createElement("div");
    ov.id="lockOv";
    ov.className="sheet-ov lock-ov";
    ov.setAttribute("role","dialog");
    ov.setAttribute("aria-modal","true");
    ov.setAttribute("aria-labelledby","lockTitle");
    ov.innerHTML=`<div class="sheet-box lock-box">
      <h2 id="lockTitle">${attr(t.title)}</h2>
      <p>${attr(t.body)}</p>
      <form>
        <label>${attr(t.label)}
          <input type="text" id="lockCode" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${attr(t.ph)}" enterkeyhint="done">
        </label>
        <p class="lock-msg" id="lockMsg" role="alert" hidden></p>
        <div class="lock-actions">
          <button type="submit" class="go">${attr(t.open)}</button>
          <a class="buy" href="${attr(BUY_LINK)}" target="_blank" rel="noopener noreferrer">${attr(t.buy)}</a>
          <button type="button" class="quiet" data-lock-close>${attr(t.close)}</button>
        </div>
      </form>
    </div>`;
    document.body.appendChild(ov);
    const input=ov.querySelector("#lockCode");
    const msg=ov.querySelector("#lockMsg");
    let settled=false;
    let succeeded=false;
    function alive(){ return !session.dead && !settled && document.body.contains(ov); }
    function finish(ok){
      if(!alive()) return;
      const open=ok||succeeded;
      settled=true;
      clearLockTimer();
      if(active===session) active=null;
      document.removeEventListener("keydown", onKey);
      ov.remove();
      if(open) fn(i);
      else {
        history.replaceState(null, "", "#tuis");
        home();
      }
    }
    function onKey(e){
      if(!alive()) return;
      if(e.key==="Escape"){ e.preventDefault(); finish(succeeded); return; }
      if(e.key!=="Tab") return;
      const nodes=[...ov.querySelectorAll("input, button, a")].filter(el=>!el.disabled);
      if(!nodes.length) return;
      const first=nodes[0], last=nodes[nodes.length-1];
      if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", e=>{
      if(e.target===ov || e.target.closest("[data-lock-close]")) finish(false);
    });
    ov.querySelector("form").addEventListener("submit", e=>{
      e.preventDefault();
      if(!alive()) return;
      const c=input.value;
      if(CODES.includes(c.trim().toUpperCase())){
        try { localStorage.setItem("cw_unlocked","yes"); } catch(err){}
        succeeded=true;
        msg.classList.remove("bad");
        msg.hidden=false;
        msg.textContent=t.ok;
        input.disabled=true;
        ov.querySelectorAll("button, a").forEach(el=>{ el.setAttribute("aria-disabled","true"); if(el.tagName==="BUTTON") el.disabled=true; });
        clearLockTimer();
        lockTimer=setTimeout(()=>finish(true), 700);
        return;
      }
      msg.classList.add("bad");
      msg.hidden=false;
      msg.textContent=t.bad;
      input.focus();
      input.select();
    });
    input.focus();
  }

  function guard(fn){
    return function(i){
      if(i>FREE && !unlocked()){
        // Don't leave a paid lesson on screen behind the dialog (a deep link
        // can draw one before this file loads). The story list can stay.
        if(!app.innerHTML.trim() || app.querySelector(".story, .tcard"))
          app.innerHTML=`${bar()}${siteFooter()}`;
        ask(i, fn);
        return;
      }
      return fn(i);
    };
  }
  lesson = guard(lesson);
  teacherPage = guard(teacherPage);

  // The page may already have drawn a locked lesson before this file ran.
  const m=location.hash.slice(1).match(/^(?:storie|les)-(\d+)$/);
  if(m && +m[1]>FREE && +m[1]<=TOTAL && !unlocked()) route();
})();
