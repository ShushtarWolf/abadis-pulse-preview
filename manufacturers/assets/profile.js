(function(){
  var bar=document.getElementById("pcompact"), hero=document.querySelector(".p-hero");
  if(!bar||!hero) return;
  function upd(){
    var show=hero.getBoundingClientRect().bottom < 4;
    bar.classList.toggle("show", show);
    bar.setAttribute("aria-hidden", show?"false":"true");
  }
  window.addEventListener("scroll", upd, {passive:true});
  window.addEventListener("resize", upd);
  upd();
})();
