(function () {
  "use strict";
  var self = document.currentScript;
  var base = self.src.replace(/[^/]*$/, "");
  var canvas = document.getElementById("mk-map");
  var dataEl = document.getElementById("map-data");
  if (!canvas || !dataEl) return;
  var data = JSON.parse(dataEl.textContent);
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return FA[+d]; }); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function css(file) {
    return new Promise(function (resolve, reject) {
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = base + file;
      l.onload = resolve;
      l.onerror = function () { l.remove(); reject(new Error(file)); };
      document.head.appendChild(l);
    });
  }
  function js(file) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = base + file; s.async = false;
      s.onload = resolve;
      s.onerror = function () { s.remove(); reject(new Error(file)); };
      document.head.appendChild(s);
    });
  }

  var card = canvas.closest(".map-card");
  var status = card.querySelector(".map-status");
  var toggle = card.querySelector(".map-toggle");
  var resetView = card.querySelector(".map-reset");
  var map = null, clusters = null, markers = {}, started = false;
  var selected = window.MK_FILTERED ? window.MK_FILTERED.slice() : data.companies.map(function (c) { return c.id; });

  function summary() {
    if (data.mode !== "directory") return;
    var set = {};
    selected.forEach(function (id) { set[id] = true; });
    var shown = data.companies.filter(function (c) { return set[c.id]; }).length;
    var missing = selected.length - shown;
    var t = fa(shown) + " تولیدکننده روی نقشه";
    if (missing > 0) t += " · " + fa(missing) + " تولیدکننده بدون موقعیت ثبت‌شده";
    status.textContent = t;
  }
  summary();

  var CAT_ICON = {
    "مصرفی و یکبارمصرف": '<path d="M14.5 3.5l6 6"/><path d="M16.5 5.5l-9 9"/><path d="M6 13l5 5"/><path d="M4 20l3.5-3.5"/><path d="M9 10l2 2"/><path d="M11.5 7.5l2 2"/><path d="M18 2.5l3.5 3.5"/>',
    "آزمایشگاهی و تشخیص (IVD)": '<path d="M6 20h12"/><path d="M9 20v-3h6v3"/><path d="M12 17c3.5 0 6-2.4 6-6"/><path d="M9.5 4.5l4 4"/><path d="M8 6l5.5 5.5"/><path d="M7 14h5"/>',
    "جراحی و اتاق عمل": '<path d="M4 20l7-7"/><path d="M10 14l6.5-8.5c.6-.8 1.8-.9 2.5-.2l.7.7c.7.7.6 1.9-.2 2.5L11 15"/><path d="M14.5 8.5l2 2"/>',
    "پایش، قلب و مراقبت ویژه": '<path d="M3 12h4l2-5 3 10 2-5h7"/>',
    "ارتوپدی و ایمپلنت": '<path d="M8.5 8.5c-1.2-2.2-4.2-2-4.8.2-.4 1.4.6 2.4 1.6 2.6-1 .3-1.8 1.4-1.4 2.7.6 2.1 3.5 2.2 4.6.2l7-7c1.1-2 4-1.9 4.6.2.4 1.3-.4 2.4-1.4 2.7 1 .2 2 1.2 1.6 2.6-.6 2.2-3.6 2.4-4.8.2"/>',
    "تجهیزات بیمارستانی و هتلینگ": '<path d="M3 18V8"/><path d="M3 14h18v4"/><path d="M21 18v-3"/><path d="M7 14v-3h5v3"/><path d="M12 11h6a3 3 0 0 1 3 3"/>',
    "دندانپزشکی": '<path d="M12 4c-2.2-1.6-5.5-.6-6 2.2-.4 2 .4 3.6.8 5.4.4 1.8.3 4.2 1.4 6.2.6 1.1 1.8 1 2.1-.2l.7-3c.2-.8 1.8-.8 2 0l.7 3c.3 1.2 1.5 1.3 2.1.2 1.1-2 1-4.4 1.4-6.2.4-1.8 1.2-3.4.8-5.4C17.5 3.4 14.2 2.4 12 4z"/>',
    "تصویربرداری و حفاظت پرتوی": '<path d="M4 8V5h3"/><path d="M17 5h3v3"/><path d="M20 16v3h-3"/><path d="M7 19H4v-3"/><path d="M8 12h8"/><path d="M12 8v8"/>',
    "توانبخشی و فیزیوتراپی": '<circle cx="12" cy="5" r="1.6"/><path d="M12 8v5h4l2 5"/><path d="M8 11.5A5 5 0 1 0 16.5 17"/><path d="M12 13H9"/>'
  };
  var CROSS = '<path d="M12 5v14"/><path d="M5 12h14"/><rect x="3.5" y="3.5" width="17" height="17" rx="4"/>';
  function avatarNode(c) {
    var span = el("span", "av sm" + (c.logo ? " has-logo" : " cat-icon"));
    span.setAttribute("aria-hidden", "true");
    if (c.logo) {
      var img = document.createElement("img");
      img.src = base + c.logo;
      img.alt = "";
      span.appendChild(img);
    } else {
      span.innerHTML = '<svg class="av-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (CAT_ICON[c.category] || CROSS) + '</svg>';
    }
    return span;
  }
  function popup(c) {
    var box = el("div", "map-pop");
    box.dir = "rtl";
    var head = el("div", "map-pop-head");
    head.appendChild(avatarNode(c));
    head.appendChild(el("strong", "map-pop-name", c.name));
    box.appendChild(head);
    var tags = el("div", "map-pop-tags");
    tags.appendChild(el("span", "pill cat", c.category));
    if (c.ours) tags.appendChild(el("span", "pill ours", "شرکت ما"));
    box.appendChild(tags);
    box.appendChild(el("div", "map-pop-city", c.location));
    if (c.precision === "city") box.appendChild(el("small", "map-note", "موقعیت تقریبی (مرکز شهر)"));
    if (data.mode === "directory") {
      var a = el("a", "map-pop-link", "مشاهده پروفایل ‹");
      a.href = c.url;
      box.appendChild(a);
    }
    return box;
  }

  function popupOptions(list) {
    var w = canvas.clientWidth || 320;
    return {
      maxWidth: Math.max(180, Math.min(list ? 290 : 270, w - 110)),
      minWidth: Math.min(180, w - 80),
      autoPan: true,
      autoPanPaddingTopLeft: L.point(56, 12),
      autoPanPaddingBottomRight: L.point(12, 12),
      className: "mk-popup"
    };
  }

  function init() {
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
    L.control.zoom({zoomInTitle: "بزرگ‌نمایی", zoomOutTitle: "کوچک‌نمایی"}).addTo(map);
    if (map.attributionControl) map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');

    var iran = L.latLngBounds([[24.8, 43.8], [40.0, 63.5]]);
    function home(animate) {
      if (data.mode === "directory") {
        map.fitBounds(iran, {padding: [8, 8], animate: !!animate});
      } else {
        var c = data.companies[0];
        var z = c.precision === "address" ? 16 : c.precision === "industrial_park" ? 13 : 11;
        map.setView([c.lat, c.lng], z, {animate: !!animate});
      }
    }
    home(false);

    var failures = 0, loaded = 0;
    var tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
    });
    var tileMsg = card.querySelector(".map-tile-error");
    tiles.on("tileload", function () { loaded++; if (tileMsg) tileMsg.hidden = true; });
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
        help.textContent = on ? "برای پیمایش صفحه، جابه‌جایی نقشه را قفل کنید یا بیرون نقشه بزنید." : "برای جابه‌جایی نقشه، روی آن بزنید یا از دو انگشت استفاده کنید.";
      }
    }
    canvas.addEventListener("touchstart", function (e) {
      if (!isTouch) {
        isTouch = true;
        map.doubleClickZoom.disable();
        setActive(false);
      }
    }, {passive: true});
    // Locking happens on outside interaction; a normal tap on the map enables dragging.
    canvas.addEventListener("click", function () {
      if (isTouch && !active) setActive(true);
    });
    document.addEventListener("click", function (e) {
      if (isTouch && active && !card.contains(e.target)) setActive(false);
    });
    if (toggle) toggle.addEventListener("click", function () { setActive(!active); });
    setActive(false);

    var pinCache = {};
    function pin(ours) {
      var key = ours ? "ours" : "normal";
      if (!pinCache[key]) {
        var color = ours ? "#0F625E" : "#A6152D";
        pinCache[key] = L.divIcon({
          className: "mk-pin",
          html: '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" aria-hidden="true" focusable="false"><path d="M17 42C17 42 3 25.5 3 16.5C3 8.5 9.2 2 17 2S31 8.5 31 16.5C31 25.5 17 42 17 42Z" fill="' + color + '" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="16.5" r="5.5" fill="#fff"/></svg>',
          iconSize: [34, 44],
          iconAnchor: [17, 42],
          popupAnchor: [0, -38]
        });
      }
      return pinCache[key];
    }

    function groupPopup(cluster) {
      var children = cluster.getAllChildMarkers();
      var list = el("div", "map-pop map-list");
      list.dir = "rtl";
      var cities = [];
      children.forEach(function (m) {
        var city = m.company.city || m.company.location;
        if (cities.indexOf(city) < 0) cities.push(city);
      });
      list.appendChild(el("strong", "map-pop-name", fa(children.length) + " تولیدکننده" + (cities.length === 1 && cities[0] ? " در " + cities[0] : "")));
      var ul = el("div", "map-list-items");
      children.forEach(function (m) { ul.appendChild(popup(m.company)); });
      list.appendChild(ul);
      var opts = popupOptions(true);
      L.popup(opts).setLatLng(cluster.getLatLng()).setContent(list).openOn(map);
    }

    if (data.mode === "directory") {
      clusters = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 45,
        zoomToBoundsOnClick: false,
        spiderfyOnMaxZoom: false,
        spiderfyOnEveryZoom: false,
        animate: !reduced,
        animateAddingMarkers: false,
        iconCreateFunction: function (cluster) {
          var n = cluster.getChildCount();
          var size = n >= 20 ? 48 : n >= 10 ? 44 : 38;
          return L.divIcon({
            className: "mk-cluster",
            html: "<span>" + fa(n) + "</span>",
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2]
          });
        }
      });
      clusters.on("clusterclick clusterkeypress", function (e) {
        if (e.type === "clusterkeypress" && e.originalEvent && e.originalEvent.keyCode !== 13 && e.originalEvent.keyCode !== 32) return;
        var cl = e.layer;
        var children = cl.getAllChildMarkers();
        var first = children[0].company.city;
        var same = children.every(function (m) { return m.company.city === first; });
        if (same || map.getZoom() >= 15) {
          groupPopup(cl);
        } else {
          map.closePopup();
          map.fitBounds(cl.getBounds(), {padding: [45, 45], maxZoom: 15});
        }
      });
    }

    data.companies.forEach(function (c) {
      var m = L.marker([c.lat, c.lng], {
        icon: pin(c.ours),
        title: c.name,
        alt: c.name,
        keyboard: true,
        riseOnHover: true
      });
      m.company = c;
      m.bindPopup(function () { return popup(c); }, popupOptions(false));
      m.on("add", function () {
        var node = m.getElement();
        if (node) node.setAttribute("aria-label", c.name);
      });
      markers[c.id] = m;
    });

    clusters && clusters.on("animationend clustermouseover", function () { labelClusters(); });
    function labelClusters() {
      canvas.querySelectorAll(".mk-cluster").forEach(function (n) {
        n.setAttribute("aria-label", "گروه " + n.textContent + " تولیدکننده");
      });
    }
    map.on("popupopen", function (e) {
      var close=e.popup.getElement().querySelector(".leaflet-popup-close-button");
      if(close){
        close.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        close.setAttribute("aria-label","بستن");
      }
    });

    if (clusters) {
      map.on("zoomend moveend", labelClusters);
      clusters.on("clusterclick", labelClusters);
    }

    function sync(initial) {
      var set = {};
      selected.forEach(function (id) { set[id] = true; });
      var visible = data.companies.filter(function (c) { return set[c.id]; }).map(function (c) { return markers[c.id]; });
      if (clusters) {
        if (!initial) map.closePopup();
        clusters.clearLayers();
        if (!map.hasLayer(clusters)) clusters.addTo(map);
        clusters.addLayers(visible);
        setTimeout(labelClusters, 300);
      } else {
        visible.forEach(function (m) { m.addTo(map); });
      }
      summary();
    }
    window.MK_MAP = map;
    window.MK_MAP_MARKERS = markers;
    sync(true);

    if (resetView) {
      resetView.hidden = false;
      resetView.addEventListener("click", function () { map.closePopup(); home(!reduced); });
    }

    var lastW = canvas.clientWidth;
    if ("ResizeObserver" in window) {
      new ResizeObserver(function () {
        if (canvas.clientWidth && canvas.clientWidth !== lastW) {
          lastW = canvas.clientWidth;
          map.invalidateSize({pan: false});
        }
      }).observe(canvas);
    } else {
      window.addEventListener("resize", function () { map.invalidateSize({pan: false}); });
    }
    var previousFilter = selected.slice().sort().join(",");
    if (data.mode === "directory") syncFilter = function () {
      sync(false);
      var key = selected.slice().sort().join(",");
      if (key === previousFilter) return;
      previousFilter = key;
      var set = {};
      selected.forEach(function (id) { set[id] = true; });
      var points = data.companies.filter(function (c) { return set[c.id]; }).map(function (c) { return L.latLng(c.lat, c.lng); });
      var filtered = document.getElementById("q").value || document.getElementById("cat").value || document.getElementById("prov").value;
      if (!filtered) {
        home(false);
      } else if (points.length) {
        var bounds = map.getBounds();
        if (points.some(function (pt) { return !bounds.contains(pt); })) {
          map.fitBounds(L.latLngBounds(points), {paddingTopLeft:[35,55],paddingBottomRight:[35,35],maxZoom:11,animate:false});
        }
      }
    };

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting && isTouch && active) setActive(false);
      }).observe(canvas);
    }
  }

  var syncFilter = null;
  document.addEventListener("mk:filter", function (e) {
    selected = e.detail.slice();
    summary();
    if (syncFilter) syncFilter();
  });

  var loading = null;
  function start() {
    if (started) return;
    started = true;
    var styles = css("leaflet/leaflet.css");
    if (data.mode === "directory") styles = styles.then(function () { return css("leaflet/MarkerCluster.css"); });
    styles = styles.then(function () { return css("maps.css"); });
    var scripts = js("leaflet/leaflet.js");
    if (data.mode === "directory") scripts = scripts.then(function () { return js("leaflet/leaflet.markercluster.js"); });
    loading = Promise.all([styles, scripts]);
    loading.then(init).catch(function (err) {
      canvas.textContent = "نقشه بارگذاری نشد.";
      var b = el("button", "map-retry", "تلاش دوباره");
      b.type = "button";
      b.addEventListener("click", function () { location.reload(); });
      canvas.appendChild(b);
      if (window.console) console.error(err);
    });
  }

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        observer.disconnect();
        start();
      }
    }, {rootMargin: "50px 0px"});
    observer.observe(canvas);
  } else {
    start();
  }
})();
