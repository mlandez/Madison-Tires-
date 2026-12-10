  /* bg-track v2: how a visitor found the site and the pages of each visit, carried into the contact form as _attr.
     Same logic as the Batch Marketing desk's bg-track.ts / t.js; keep them in step.
     Raw facts only, kept in this browser (no cookies, nothing sent) until a form is sent. */
  (function() {
    var KEY = "bg.attr", VISIT = "bg.visit", KEEP_MS = 90 * 86400000, MAX_VISITS = 10, MAX_PAGES = 30, MAX_FIELD = 7000;
    var PARAM = /^(utm_[a-z_]+|gclid|gbraid|wbraid|msclkid|fbclid|oppref|ttclid|li_fat_id|twclid|campaignid|adgroupid|keyword|matchtype|network|bg_[a-z]+)$/;
    function read(store, key) { try { return JSON.parse(store.getItem(key) || "null"); } catch (e) { return null; } }
    function write(store, key, v) { try { store.setItem(key, JSON.stringify(v)); } catch (e) {} }
    function device() {
      var ua = navigator.userAgent;
      if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "tablet";
      if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "mobile";
      return "desktop";
    }
    // every page here is a full load: a new visit starts a history entry, later pages add to it
    try {
      var now = Date.now();
      var visit = read(sessionStorage, VISIT);
      var newVisit = !visit;
      var start = (visit && visit.start) || now;
      write(sessionStorage, VISIT, { pages: ((visit && visit.pages) || 0) + 1, start: start });
      var url = new URL(location.href);
      var path = url.pathname.slice(0, 120);
      var q = {}, hasQ = false;
      url.searchParams.forEach(function(v, k) {
        var key = k.toLowerCase();
        if (PARAM.test(key) && v) { q[key] = v.slice(0, 200); hasQ = true; }
      });
      var ref;
      if (document.referrer) {
        try {
          var h = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, "");
          if (h && h !== url.hostname.toLowerCase().replace(/^www\./, "")) ref = h;
        } catch (e) {}
      }
      var touch = { ts: new Date(now).toISOString(), landing: url.pathname.slice(0, 200) };
      if (ref) touch.ref = ref;
      if (hasQ) touch.q = q;
      var signal = !!ref || hasQ;
      var s = read(localStorage, KEY) || {};
      if (s.first && now - Date.parse(s.first.ts) > KEEP_MS) s = {};
      if (!s.first) s.first = touch;
      if (signal && (newVisit || hasQ)) s.last = touch;
      if (newVisit) {
        s.visits = (s.visits || 0) + 1;
        var entry = { ts: touch.ts, landing: touch.landing, p: [[0, path]] };
        if (ref) entry.ref = ref;
        if (hasQ) entry.q = q;
        s.hist = (s.hist || []).concat([entry]).slice(-MAX_VISITS);
      } else if (s.hist && s.hist.length) {
        var cur = s.hist[s.hist.length - 1];
        var lastP = cur.p && cur.p[cur.p.length - 1];
        if (cur.p && cur.p.length < MAX_PAGES && (!lastP || lastP[1] !== path)) cur.p.push([Math.round((now - start) / 1000), path]);
      }
      write(localStorage, KEY, s);
    } catch (e) {}
    // what the contact form sends as _attr (a JSON string; the desk's lead hook takes flat fields)
    window.bgAttr = function() {
      try {
        var st = read(localStorage, KEY) || {};
        var vi = read(sessionStorage, VISIT);
        var out = { v: 2, first: st.first, last: st.last, visits: st.visits || 1, pages: (vi && vi.pages) || 1, device: device(), hist: (st.hist || []).slice() };
        var json = JSON.stringify(out);
        while (json.length > MAX_FIELD && out.hist.length) { out.hist.shift(); json = JSON.stringify(out); }
        return json;
      } catch (e) { return ""; }
    };
  })();
  
