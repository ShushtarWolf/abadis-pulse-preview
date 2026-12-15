(function(){
  // Business box sub-tabs: switch only that sub-section's headlines.
  document.querySelectorAll('.tabs').forEach(function(tl){
    tl.querySelectorAll('button').forEach(function(b){
      b.addEventListener('click',function(){
        var box=b.closest('.box');
        tl.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false');});
        box.querySelectorAll('.panel').forEach(function(p){p.hidden=(p.id!==b.getAttribute('data-t'));});
      });
    });
  });
  // Client-side search (search page only).
  var idx=window.PULSE_INDEX; if(!idx) return;
  var cats={}; (window.PULSE_CATS||[]).forEach(function(c){cats[c.slug]=c.t;});
  function norm(s){return (s||'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u0670]/g,'').replace(/\u200c/g,' ').replace(/[أإ]/g,'ا').toLowerCase();}
  idx.forEach(function(it){it._n=norm(it.t+' '+it.s);});
  var q=document.getElementById('q'),fc=document.getElementById('fc'),fs=document.getElementById('fs'),d1=document.getElementById('fd1'),d2=document.getElementById('fd2');
  var res=document.getElementById('results'),cnt=document.getElementById('count'),act=document.getElementById('active');
  var params=new URLSearchParams(location.search); q.value=params.get('q')||''; fc.value=params.get('c')||'';
  function esc(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML;}
  function chip(label,clear){var b=document.createElement('button');b.type='button';b.className='chip on';b.innerHTML=esc(label)+'<span class="x" aria-hidden="true">×</span>';b.setAttribute('aria-label','پاک کردن فیلتر '+label);b.onclick=function(){clear();run();};act.appendChild(b);}
  function run(){
    var words=norm(q.value).split(/\s+/).filter(Boolean);
    var out=idx.filter(function(it){
      if(fc.value&&it.c!==fc.value) return false;
      if(fs.value&&it.src!==fs.value) return false;
      if(d1.value&&it.d<d1.value) return false;
      if(d2.value&&it.d>d2.value) return false;
      for(var i=0;i<words.length;i++){if(it._n.indexOf(words[i])<0) return false;}
      return true;
    });
    act.innerHTML='';
    if(q.value) chip('«'+q.value+'»',function(){q.value='';});
    if(fc.value) chip(cats[fc.value]||fc.value,function(){fc.value='';});
    if(fs.value) chip(fs.value,function(){fs.value='';});
    if(d1.value) chip('از '+d1.value,function(){d1.value='';});
    if(d2.value) chip('تا '+d2.value,function(){d2.value='';});
    cnt.textContent=out.length.toLocaleString('fa-IR')+' نتیجه';
    res.innerHTML=out.slice(0,200).map(function(it){
      return '<li><a href="../n/'+it.i+'.html">'+esc(it.t)+'</a><span class="srcline"><span class="ctag">'+esc(cats[it.c]||'')+'</span> '+esc(it.src)+' | '+esc(it.w)+'</span></li>';
    }).join('')||'<li class="empty">نتیجه‌ای پیدا نشد.</li>';
  }
  [q,fc,fs,d1,d2].forEach(function(el){el.addEventListener('input',run);el.addEventListener('change',run);});
  run();
})();
