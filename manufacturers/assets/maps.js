(function () {
  var card = document.querySelector("[data-map]");
  if (!card) return;
  var mode = card.getAttribute("data-map");
  var dataNode = card.querySelector(".map-data");
  var data = dataNode ? JSON.parse(dataNode.textContent) : { mode: mode, assets: "assets", companies: [] };
  var canvas = card.querySelector(".mk-map");
  var status = card.querySelector(".map-status");
  var resetView = card.querySelector(".map-reset");
  var toggle = card.querySelector(".map-toggle");
  var map = null, clusters = null, markers = {}, started = false, initialized = false;
  var selected = null;

  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function fa(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "٬").replace(/\d/g, function (d) { return FA[+d]; }); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function css(path) {
    return new Promise(function (resolve, reject) {
      var href = data.assets + "/" + path;
      if (document.querySelector('link[href="' + href + '"]')) return resolve();
      var link = document.createElement("link");
      link.rel = "stylesheet"; link.href = href;
      link.onload = resolve; link.onerror = reject;
      document.head.appendChild(link);
    });
  }
  function js(path) {
    return new Promise(function (resolve, reject) {
      var src = data.assets + "/" + path;
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.getAttribute("data-loaded")) return resolve();
        existing.addEventListener("load", resolve);
        existing.addEventListener("error", reject);
        return;
      }
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { s.setAttribute("data-loaded", "1"); resolve(); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function hydrateFromDirectory(list) {
    data.companies = [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.lat && c.lng) {
        data.companies.push({
          id: c.id,
          name: c.fa,
          category: c.cat || (c.retailOnly ? "فروشگاه خرده‌فروشی" : "تجهیزات پزشکی"),
          location: c.city && c.prov && c.city !== c.prov ? (c.prov + "، " + c.city) : (c.city || c.prov || ""),
          city: c.city || c.prov || "",
          lat: c.lat,
          lng: c.lng,
          ours: c.ours
        });
      }
    }
    if (!selected) selected = window.MK_FILTERED || data.companies.map(function (c) { return c.id; });
  }

  function summary() {
    if (!status || data.mode !== "directory") return;
    if (!data.companies.length) {
      status.textContent = "در حال بارگذاری موقعیت شرکت‌ها...";
      return;
    }
    var set = {};
    (selected || []).forEach(function (id) { set[id] = true; });
    var shown = 0;
    for (var i = 0; i < data.companies.length; i++) {
      if (set[data.companies[i].id]) shown++;
    }
    status.textContent = fa(shown) + " شرکت با موقعیت مشخص روی نقشه";
  }

  function popup(c) {
    var box = el("div", "map-pop");
    box.dir = "rtl";
    box.appendChild(el("strong", "map-pop-name", c.name));
    if (c.category) box.appendChild(el("div", "map-pop-cat", c.category));
    if (c.location) box.appendChild(el("div", "map-pop-loc", c.location));
    if (data.mode === "directory") {
      var link = el("a", "map-pop-link", "مشاهده پروفایل");
      link.href = "company/" + c.id + ".html";
      box.appendChild(link);
    }
    return box;
  }

  function init() {
    if (initialized) return;
    if (data.mode === "directory" && !data.companies.length) {
      if (window.MK_ALL_COMPANIES && window.MK_ALL_COMPANIES.length) {
        hydrateFromDirectory(window.MK_ALL_COMPANIES);
      } else {
        return; // wait for mk:data-ready
      }
    }
    initialized = true;
    var touchQuery = window.matchMedia ? window.matchMedia("(pointer: coarse)") : null;
    var isTouch = !!(touchQuery && touchQuery.matches);
    var active = false;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    canvas.textContent = "";
    map = L.map(canvas, {
      scrollWheelZoom: false,
      dragging: !isTouch,
      doubleClickZoom: !isTouch,
      touchZoom: true,
      zoomSnap: 0.5,
      zoomDelta: 1,
      minZoom: 4,
      maxZoom: 18,
      zoomControl: false,
      zoomAnimation: !reduced,
      fadeAnimation: !reduced,
      markerZoomAnimation: !reduced,
      attributionControl: true
    });
    L.control.zoom({ zoomInTitle: "بزرگ‌نمایی", zoomOutTitle: "کوچک‌نمایی" }).addTo(map);
    if (map.attributionControl) map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');

    var iran = L.latLngBounds([[24.8, 43.8], [40.0, 63.5]]);
    function home(animate) {
      if (data.mode === "directory") {
        map.fitBounds(iran, { padding: [8, 8], animate: !!animate });
      } else if (data.companies[0]) {
        var c = data.companies[0];
        var z = c.precision === "address" ? 16 : c.precision === "industrial_park" ? 13 : 11;
        map.setView([c.lat, c.lng], z, { animate: !!animate });
      }
    }
    home(false);

    var failures = 0;
    var tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    });
    var tileMsg = card.querySelector(".map-tile-error");
    tiles.on("tileload", function () { if (tileMsg) tileMsg.hidden = true; });
    tiles.on("tileerror", function () {
      failures++;
      if (tileMsg && failures >= 3 && !canvas.querySelector(".leaflet-tile-loaded")) tileMsg.hidden = false;
    });
    tiles.addTo(map);

    function setActive(on) {
      active = on;
      if (!isTouch) {
        map.dragging.enable();
        canvas.classList.remove("touch-locked");
        if (toggle) toggle.hidden = true;
        return;
      }
      if (on) map.dragging.enable(); else map.dragging.disable();
      canvas.classList.toggle("touch-locked", !on);
      if (toggle) {
        toggle.hidden = false;
        toggle.textContent = on ? "قفل جابه‌جایی نقشه" : "فعال‌سازی جابه‌جایی";
        toggle.setAttribute("aria-pressed", on ? "true" : "false");
      }
      var help = card.querySelector(".map-touch-help");
      if (help) {
        help.hidden = false;
        help.textContent = on ? "برای پیمایش صفحه، جابه‌جایی نقشه را قفل کنید." : "برای جابه‌جایی نقشه، روی آن بزنید.";
      }
    }
    canvas.addEventListener("touchstart", function () {
      if (!isTouch) { isTouch = true; map.doubleClickZoom.disable(); setActive(false); }
    }, { passive: true });
    canvas.addEventListener("click", function () { if (isTouch && !active) setActive(true); });
    document.addEventListener("click", function (e) { if (isTouch && active && !card.contains(e.target)) setActive(false); });
    if (toggle) toggle.addEventListener("click", function () { setActive(!active); });
    setActive(false);

    var pinCache = {};
    function pin(ours) {
      var key = ours ? "ours" : "normal";
      if (!pinCache[key]) {
        var color = ours ? "#0F625E" : "#A6152D";
        pinCache[key] = L.divIcon({
          className: "mk-pin",
          html: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 42C17 42 3 25.5 3 16.5C3 8.5 9.2 2 17 2S31 8.5 31 16.5C31 25.5 17 42 17 42Z" fill="' + color + '" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="16.5" r="5.5" fill="#fff"/></svg>',
          iconSize: [28, 36],
          iconAnchor: [14, 34],
          popupAnchor: [0, -32]
        });
      }
      return pinCache[key];
    }

    function groupPopup(cluster) {
      var children = cluster.getAllChildMarkers();
      var list = el("div", "map-pop map-list");
      list.dir = "rtl";
      list.appendChild(el("strong", "map-pop-name", fa(children.length) + " شرکت در این محدوده"));
      var ul = el("div", "map-list-items");
      var cap = Math.min(children.length, 20);
      for (var i = 0; i < cap; i++) ul.appendChild(popup(children[i].company));
      if (children.length > cap) {
        ul.appendChild(el("div", "map-pop-cat", "و " + fa(children.length - cap) + " شرکت دیگر (برای مشاهده، بزرگ‌نمایی کنید)"));
      }
      list.appendChild(ul);
      return list;
    }

    var popOpts = { maxWidth: 270, autoPan: true, className: "mk-popup" };

    if (data.mode === "directory" && L.markerClusterGroup) {
      clusters = L.markerClusterGroup({
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        spiderfyOnMaxZoom: false,
        chunkedLoading: true,
        chunkInterval: 100,
        chunkDelay: 25,
        maxClusterRadius: 52,
        iconCreateFunction: function (cluster) {
          var n = cluster.getChildCount();
          var sz = n >= 500 ? "lg" : n >= 50 ? "md" : "sm";
          return L.divIcon({
            html: "<div><span>" + fa(n) + "</span></div>",
            className: "mk-cluster mk-cluster-" + sz,
            iconSize: L.point(40, 40)
          });
        }
      });
      clusters.on("clusterclick", function (a) {
        if (map.getZoom() >= 15 || a.layer.getChildCount() <= 8) {
          L.popup(popOpts).setLatLng(a.layer.getLatLng()).setContent(groupPopup(a.layer)).openOn(map);
        }
      });
    }

    for (var i = 0; i < data.companies.length; i++) {
      var c = data.companies[i];
      var m = L.marker([c.lat, c.lng], { icon: pin(c.ours), title: c.name });
      m.company = c;
      m.bindPopup(function (layer) { return popup(layer.company); }, popOpts);
      markers[c.id] = m;
    }

    function sync(initial) {
      if (!selected) selected = data.companies.map(function (c) { return c.id; });
      var set = {};
      for (var i = 0; i < selected.length; i++) set[selected[i]] = true;
      var visible = [];
      for (var j = 0; j < data.companies.length; j++) {
        var cid = data.companies[j].id;
        if (set[cid] && markers[cid]) visible.push(markers[cid]);
      }
      if (clusters) {
        if (!initial) map.closePopup();
        clusters.clearLayers();
        if (!map.hasLayer(clusters)) clusters.addTo(map);
        clusters.addLayers(visible);
      } else {
        visible.forEach(function (m) { m.addTo(map); });
      }
      summary();
    }

    window.MK_MAP = map;
    sync(true);

    if (resetView) {
      resetView.hidden = false;
      resetView.addEventListener("click", function () { map.closePopup(); home(!reduced); });
    }

    var filterTimer = null;
    if (data.mode === "directory") {
      syncFilter = function () {
        clearTimeout(filterTimer);
        filterTimer = setTimeout(function () { sync(false); }, 100);
      };
    }
  }

  var syncFilter = null;
  document.addEventListener("mk:data-ready", function (e) {
    if (data.mode === "directory") {
      hydrateFromDirectory(e.detail || []);
      summary();
      if (started && window.L) init();
    }
  });
  document.addEventListener("mk:filter", function (e) {
    selected = (e.detail || []).slice();
    summary();
    if (syncFilter) syncFilter();
  });

  function start() {
    if (started) return;
    started = true;
    var styles = css("leaflet/leaflet.css");
    if (data.mode === "directory") styles = styles.then(function () { return css("leaflet/MarkerCluster.css"); });
    styles = styles.then(function () { return css("maps.css"); });
    var scripts = js("leaflet/leaflet.js");
    if (data.mode === "directory") scripts = scripts.then(function () { return js("leaflet/leaflet.markercluster.js"); });
    Promise.all([styles, scripts]).then(init).catch(function (err) {
      canvas.textContent = "نقشه بارگذاری نشد.";
      if (window.console) console.error(err);
    });
  }

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        observer.disconnect();
        start();
      }
    }, { rootMargin: "80px 0px" });
    observer.observe(canvas);
  } else {
    start();
  }
})();
