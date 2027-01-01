(function(){
  var FA="۰۱۲۳۴۵۶۷۸۹";
  function fa(n){
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"٬").replace(/\d/g,function(d){return FA[+d];});
  }
  function esc(s){
    return String(s||"").replace(/[&<>"']/g,function(m){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m];});
  }
  function norm(s){
    return String(s||"").toLowerCase()
      .replace(/[يك]/g,function(c){return c==="ي"?"ی":"ک";})
      .replace(/[أإآ]/g,"ا").replace(/\u200c/g," ")
      .replace(/[۰-۹]/g,function(d){return String("۰۱۲۳۴۵۶۷۸۹".indexOf(d));})
      .replace(/\s+/g," ").trim();
  }

  var IC={
    factory:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V10l6 3.5V10l6 3.5V4h6v17z"/><path d="M7 17h2m3 0h2m3 0h1"/></svg>',
    importer:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
    exporter:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m0 0l-4 4m4-4l4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
    distributor:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="13" height="10" rx="1.5"/><path d="M15 9h4l3 3v4h-7V9z"/><circle cx="6.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/></svg>',
    shop:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>',
    pin:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    left:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    badge:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
    spark:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z"/></svg>',
    search:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };

  var q=document.getElementById("q");
  var fc=document.getElementById("cat");
  var fp=document.getElementById("prov");
  var fs=document.getElementById("sort");
  var fkb=document.getElementById("kb-only");
  var reset=document.getElementById("reset");
  var cards=document.getElementById("cards");
  var cnt=document.getElementById("cnt");
  var loadMoreWrap=document.getElementById("load-more-wrap");
  var loadMoreBtn=document.getElementById("load-more");
  var loadMoreInfo=document.getElementById("load-more-info");
  var typeTabs=[].slice.call(document.querySelectorAll(".type-tab[data-type]"));
  var distSubWrap=document.getElementById("dist-subwrap");
  var distSubTabs=[].slice.call(document.querySelectorAll(".dist-subtab[data-dist]"));

  var params=new URLSearchParams(window.location.search);
  var selectedType=params.get("type")||"";
  if(["","producer","importer","exporter","distributor"].indexOf(selectedType)<0) selectedType="";
  var selectedDist=params.get("dist")||"";
  if(["","wholesale","retail"].indexOf(selectedDist)<0) selectedDist="";

  var META=null, ALL=[], FILTERED=[], SHOWN=0, PAGE_SIZE=36;

  function syncUrl(){
    try{
      var u=new URL(window.location.href);
      if(selectedType) u.searchParams.set("type",selectedType); else u.searchParams.delete("type");
      if(selectedType==="distributor" && selectedDist) u.searchParams.set("dist",selectedDist); else u.searchParams.delete("dist");
      window.history.replaceState(window.history.state,"",u.pathname+u.search+u.hash);
    }catch(e){}
  }

  function typeBadges(c){
    var out=[];
    if(c.tb&1) out.push('<span class="pill type-badge type-producer">'+IC.factory+'تولیدکننده</span>');
    if(c.tb&2) out.push('<span class="pill type-badge type-importer">'+IC.importer+'واردکننده</span>');
    if(c.tb&4) out.push('<span class="pill type-badge type-exporter">'+IC.exporter+'صادرکننده</span>');
    if(c.ds&1) out.push('<span class="pill type-badge type-dist-wholesale">'+IC.distributor+'توزیع‌کننده عمده/استانی</span>');
    if(c.ds&2) out.push('<span class="pill type-badge type-dist-retail">'+IC.shop+'فروشگاه خرده‌فروشی</span>');
    else if((c.tb&8)&&!(c.ds&1)) out.push('<span class="pill type-badge type-distributor">'+IC.distributor+'توزیع‌کننده</span>');
    return out.join("");
  }

  function avatarIcon(c){
    if(c.logo) return '<span class="av has-logo" aria-hidden="true"><img src="'+esc(c.logo)+'" alt="" loading="lazy"></span>';
    var ic=IC.distributor;
    if(c.tb&1) ic=IC.factory;
    else if(c.tb&2) ic=IC.importer;
    else if(c.tb&4) ic=IC.exporter;
    else if((c.ds&2)&&!(c.ds&1)) ic=IC.shop;
    return '<span class="av cat-icon" aria-hidden="true">'+ic+'</span>';
  }

  function cardHtml(c){
    var loc=c.prov && c.city && c.city!==c.prov ? (c.prov+"، "+c.city) : (c.city||c.prov||"");
    return '<article class="card'+(c.ours?' ours':'')+'">'
      +'<div class="ch">'+avatarIcon(c)+'<div><h3><a href="company/'+esc(c.id)+'.html">'+esc(c.fa)+'</a></h3>'+(c.en?'<div class="en" dir="ltr">'+esc(c.en)+'</div>':'')+'</div></div>'
      +'<div class="chips-row">'+typeBadges(c)+(c.cat?'<span class="pill cat">'+esc(c.cat)+'</span>':'')+(c.kb?'<span class="pill kb-badge">'+IC.spark+'دانش‌بنیان</span>':'')+(c.ours?'<span class="pill ours">شرکت ما</span>':'')+'</div>'
      +'<p class="prod">'+esc(c.prod)+'</p>'
      +'<div class="loc">'+IC.pin+'<span>'+(loc?esc(loc):"محل در فهرست IMED ذکر نشده")+'</span></div>'
      +'<div class="cf"><a class="more" href="company/'+esc(c.id)+'.html">مشاهده پروفایل '+IC.left+'</a>'
      +(c.permits?'<span class="certs-n">'+IC.badge+fa(c.permits)+' رکورد/مجوز IMED</span>':'<span></span>')
      +'</div></article>';
  }

  function renderPage(append){
    var nextEnd=Math.min(FILTERED.length, append ? SHOWN+PAGE_SIZE : PAGE_SIZE);
    var slice=FILTERED.slice(append ? SHOWN : 0, nextEnd);
    var html=slice.map(cardHtml).join("");
    if(append){
      cards.insertAdjacentHTML("beforeend", html);
    } else if(FILTERED.length){
      cards.innerHTML=html;
    } else {
      cards.innerHTML='<div class="empty"><span class="ei">'+IC.search+'</span><b>شرکتی با این مشخصات پیدا نشد</b><span>عبارت جستجو را کوتاه‌تر کنید یا فیلترها را پاک کنید.</span><br><button type="button" class="btn ghost" id="empty-reset">نمایش همه شرکت‌ها</button></div>';
      var er=document.getElementById("empty-reset");
      if(er) er.addEventListener("click", clearAll);
    }
    SHOWN=nextEnd;
    if(SHOWN < FILTERED.length){
      loadMoreWrap.hidden=false;
      var rem=FILTERED.length - SHOWN;
      loadMoreBtn.textContent="نمایش "+fa(Math.min(PAGE_SIZE, rem))+" شرکت بعدی";
      loadMoreInfo.textContent="نمایش "+fa(SHOWN)+" از "+fa(FILTERED.length)+" شرکت";
    } else {
      loadMoreWrap.hidden=true;
    }
  }

  function applyFilters(){
    if(!ALL.length) return;
    var nq=norm(q.value.trim());
    var catVal=fc.value;
    var provVal=fp.value;
    var kbOnly=fkb && fkb.checked;
    var sortVal=fs ? fs.value : "default";

    var base=[];
    var counts={"":0,producer:0,importer:0,exporter:0,distributor:0};
    var dcounts={"":0,wholesale:0,retail:0};

    for(var i=0;i<ALL.length;i++){
      var x=ALL[i];
      if(catVal && x.cat!==catVal) continue;
      if(provVal && x.prov!==provVal) continue;
      if(kbOnly && !x.kb) continue;
      if(nq && x._n.indexOf(nq)<0) continue;
      base.push(x);
      counts[""]++;
      if(x.tb&1) counts.producer++;
      if(x.tb&2) counts.importer++;
      if(x.tb&4) counts.exporter++;
      if(x.tb&8){
        counts.distributor++;
        dcounts[""]++;
        if(x.ds&1) dcounts.wholesale++;
        if(x.ds&2) dcounts.retail++;
      }
    }

    typeTabs.forEach(function(t){
      var k=t.getAttribute("data-type");
      t.setAttribute("aria-pressed", k===selectedType ? "true" : "false");
      var sm=t.querySelector("small");
      if(sm) sm.textContent=fa(counts[k]||0);
    });

    if(distSubWrap){
      distSubWrap.hidden=(selectedType!=="distributor");
      distSubTabs.forEach(function(t){
        var k=t.getAttribute("data-dist");
        t.setAttribute("aria-pressed", k===selectedDist ? "true" : "false");
        var sm=t.querySelector("small");
        if(sm) sm.textContent=fa(dcounts[k]||0);
      });
    }

    var out;
    if(!selectedType){
      out=base;
    } else {
      var bit=selectedType==="producer"?1:selectedType==="importer"?2:selectedType==="exporter"?4:8;
      out=base.filter(function(x){
        if(!(x.tb&bit)) return false;
        if(selectedType==="distributor" && selectedDist==="wholesale") return !!(x.ds&1);
        if(selectedType==="distributor" && selectedDist==="retail") return !!(x.ds&2);
        return true;
      });
    }

    if(sortVal==="permits"){
      out=out.slice().sort(function(a,b){return (b.permits-a.permits)||(a.idx-b.idx);});
    } else if(sortVal==="name"){
      out=out.slice().sort(function(a,b){return a.fa.localeCompare(b.fa,"fa");});
    }
    // default order is already pre-sorted by priority (ours first, producers/enriched/wholesale before retail-only)

    FILTERED=out;
    renderPage(false);

    cnt.innerHTML='<b>'+fa(out.length)+'</b> شرکت'+(out.length!==ALL.length?' از '+fa(ALL.length):'')+' نمایش داده می‌شود';
    reset.hidden=!(q.value||catVal||provVal||kbOnly||selectedType||selectedDist||(sortVal&&sortVal!=="default"));

    var ids=out.map(function(x){return x.id;});
    window.MK_FILTERED=ids;
    document.dispatchEvent(new CustomEvent("mk:filter",{detail:ids}));
  }

  function clearAll(){
    q.value=""; fc.value=""; fp.value="";
    if(fkb) fkb.checked=false;
    if(fs) fs.value="default";
    selectedType=""; selectedDist="";
    syncUrl();
    applyFilters();
  }

  var searchTimer=null;
  q.addEventListener("input", function(){
    clearTimeout(searchTimer);
    searchTimer=setTimeout(applyFilters, 120);
  });
  fc.addEventListener("change", applyFilters);
  fp.addEventListener("change", applyFilters);
  if(fs) fs.addEventListener("change", applyFilters);
  if(fkb) fkb.addEventListener("change", applyFilters);
  reset.addEventListener("click", clearAll);
  if(loadMoreBtn) loadMoreBtn.addEventListener("click", function(){ renderPage(true); });

  typeTabs.forEach(function(t){
    t.addEventListener("click", function(){
      selectedType=t.getAttribute("data-type");
      if(selectedType!=="distributor") selectedDist="";
      syncUrl();
      applyFilters();
    });
  });
  distSubTabs.forEach(function(t){
    t.addEventListener("click", function(){
      selectedDist=t.getAttribute("data-dist");
      syncUrl();
      applyFilters();
    });
  });

  // Load metadata + 4 chunks in parallel
  cnt.textContent="در حال بارگذاری اطلاعات ۸٬۵۸۵ شرکت...";
  fetch("data/index-meta.json?v=20270102-imed8585")
    .then(function(r){ return r.json(); })
    .then(function(meta){
      META=meta;
      // Populate province & category dropdowns
      meta.provinces.forEach(function(p){
        var opt=document.createElement("option");
        opt.value=p[0]; opt.textContent=p[0]+" ("+fa(p[1])+")";
        fp.appendChild(opt);
      });
      meta.categories.forEach(function(c){
        var opt=document.createElement("option");
        opt.value=c[0]; opt.textContent=c[0]+" ("+fa(c[1])+")";
        fc.appendChild(opt);
      });
      return Promise.all(meta.chunks.map(function(fn){
        return fetch("data/"+fn+"?v=20270102-imed8585").then(function(r){return r.json();});
      }));
    })
    .then(function(chunks){
      var provs=META.provinces.map(function(p){return p[0];});
      var cats=META.categories.map(function(c){return c[0];});
      var rows=[], idx=0;
      chunks.forEach(function(ch){
        for(var i=0;i<ch.length;i++){
          var r=ch[i];
          var prov=r[6]>=0 ? provs[r[6]] : "";
          var cat=r[8]>=0 ? cats[r[8]] : "";
          var fl=r[10];
          var obj={
            idx:idx++,
            id:r[0], fa:r[1], en:r[2], nid:r[3],
            tb:r[4], ds:r[5],
            prov:prov, city:r[7], cat:cat,
            permits:r[9],
            kb:!!(fl&1), ours:!!(fl&2), hasWeb:!!(fl&4), retailOnly:!!(fl&8),
            logo:r[11], prod:r[12],
            lat:r[13], lng:r[14]
          };
          obj._n=norm(obj.fa+" "+obj.en+" "+obj.nid+" "+obj.city+" "+obj.prov+" "+obj.cat+" "+obj.prod);
          rows.push(obj);
        }
      });
      ALL=rows;
      window.MK_ALL_COMPANIES=ALL;
      document.dispatchEvent(new CustomEvent("mk:data-ready",{detail:ALL}));
      applyFilters();
    })
    .catch(function(err){
      cnt.textContent="خطا در بارگذاری داده‌ها.";
      if(window.console) console.error(err);
    });
})();
