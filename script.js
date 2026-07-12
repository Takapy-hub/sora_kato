/* ================================================================
   SORA — Interactive Globe + Site Interactions
   ================================================================ */

"use strict";

/* ── Language ──────────────────────────────────────────────────── */
const html = document.documentElement;
let currentLang = html.getAttribute("data-lang") || "ja";

const langToggleBtn = document.querySelector("[data-lang-toggle]");
if (langToggleBtn) {
  langToggleBtn.textContent = currentLang === "ja" ? "EN" : "JP";

  langToggleBtn.addEventListener("click", () => {
    currentLang = currentLang === "ja" ? "en" : "ja";
    html.setAttribute("data-lang", currentLang);
    html.setAttribute("lang", currentLang);
    langToggleBtn.textContent = currentLang === "ja" ? "EN" : "JP";
    updateSelectOptions();
    refreshGlobePopup();
  });
}

html.classList.add("js");

/* ── Header ────────────────────────────────────────────────────── */
const header      = document.querySelector("[data-header]");
const menuButton  = document.querySelector("[data-menu-button]");
const navLinks    = document.querySelectorAll(".site-nav a");
const allSections = document.querySelectorAll("main section[id]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

window.addEventListener("scroll", () => {
  header.classList.toggle("is-scrolled", window.scrollY > 20);
}, { passive: true });
header.classList.toggle("is-scrolled", window.scrollY > 20);

function closeMenu() {
  header.classList.remove("is-open");
  document.body.classList.remove("nav-open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation");
}

menuButton.addEventListener("click", () => {
  const open = !header.classList.contains("is-open");
  header.classList.toggle("is-open", open);
  document.body.classList.toggle("nav-open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
});

navLinks.forEach(link => {
  link.addEventListener("click", e => {
    const href = link.getAttribute("href");
    if (!href?.startsWith("#")) return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    closeMenu();
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", href);
  });
});

/* Active nav link via IntersectionObserver */
if ("IntersectionObserver" in window) {
  const sectionObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(l =>
          l.classList.toggle("is-active", l.getAttribute("href") === `#${entry.target.id}`)
        );
      }
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  allSections.forEach(s => sectionObs.observe(s));
}

/* ── Reveal on scroll ──────────────────────────────────────────── */
if ("IntersectionObserver" in window && !reducedMotion) {
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealObs.unobserve(entry.target);
    });
  }, { threshold: 0.1 });
  document.querySelectorAll(".reveal").forEach(el => revealObs.observe(el));
} else {
  document.querySelectorAll(".reveal").forEach(el => el.classList.add("is-visible"));
}

/* ── Service card → pre-select form dropdown ───────────────────── */
document.querySelectorAll("[data-service]").forEach(btn => {
  btn.addEventListener("click", () => {
    const select = document.getElementById("f-service");
    if (select) select.value = btn.dataset.service;
  });
});

/* ── Contact form ──────────────────────────────────────────────── */
const SELECT_OPTIONS = [
  { value: "",               ja: "-- 選択してください --",                  en: "-- Select a service --" },
  { value: "performance",   ja: "よさこい・参加型パフォーマンス出演",        en: "Yosakoi Dance & Interactive Performance" },
  { value: "workshop",      ja: "日本文化・ソーランワークショップ",           en: "Japanese Culture & Soran Workshop" },
  { value: "omatsuri-talk", ja: "OMATSURI TALK",                          en: "OMATSURI TALK" },
  { value: "other",         ja: "その他",                                   en: "Other / General Inquiry" },
];

function updateSelectOptions() {
  const select = document.getElementById("f-service");
  if (!select) return;
  const saved = select.value;
  select.innerHTML = "";
  SELECT_OPTIONS.forEach(opt => {
    const el = document.createElement("option");
    el.value = opt.value;
    el.textContent = opt[currentLang];
    select.appendChild(el);
  });
  select.value = saved;
}
updateSelectOptions();

const contactForm = document.getElementById("contact-form");
const formSuccess = document.getElementById("form-success");
const formError = document.getElementById("form-error");

if (contactForm) {
  const submitButton = contactForm.querySelector("[type='submit']");
  let isSubmitting = false;

  function setSubmitButtonLoading(loading) {
    if (!submitButton) return;
    submitButton.disabled = loading;
    const ja = submitButton.querySelector(".ja");
    const en = submitButton.querySelector(".en");
    if (ja) ja.textContent = loading ? "送信中..." : "送信する";
    if (en) en.textContent = loading ? "Sending..." : "Send Message";
  }

  function showFormError(jaMessage, enMessage) {
    if (!formError) return;
    const ja = formError.querySelector(".ja");
    const en = formError.querySelector(".en");
    if (ja) ja.textContent = jaMessage;
    if (en) en.textContent = enMessage;
    formError.classList.remove("hidden");
  }

  function hideFormError() {
    if (formError) formError.classList.add("hidden");
  }

  function validateContactForm() {
    let valid = true;
    contactForm.querySelectorAll("[required]").forEach(el => {
      const invalid = !el.value.trim() || !el.checkValidity();
      el.classList.toggle("error", invalid);
      if (invalid) {
        el.setAttribute("aria-invalid", "true");
        valid = false;
      } else {
        el.removeAttribute("aria-invalid");
      }
    });
    if (!valid) {
      showFormError(
        "必須項目とメールアドレスの形式を確認してください。",
        "Please check the required fields and email address format."
      );
    }
    return valid;
  }

  function getFormspreeErrorMessage(result) {
    if (!result) return "";
    if (Array.isArray(result.errors) && result.errors.length) {
      return result.errors
        .map(error => error.message || error.code || error.field)
        .filter(Boolean)
        .join(" / ");
    }
    return result.error || result.message || "";
  }

  contactForm.addEventListener("submit", async e => {
    e.preventDefault();
    if (isSubmitting) return;

    hideFormError();
    if (!validateContactForm()) return;

    isSubmitting = true;
    setSubmitButtonLoading(true);

    const formData = new FormData(contactForm);
    const senderName = formData.get("name")?.toString().trim() || "お名前未入力";
    formData.set("subject", `【SORA Website】お問い合わせ：${senderName}`);

    try {
      const response = await fetch(contactForm.action, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" },
      });
      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (!response.ok) {
        const detail = getFormspreeErrorMessage(result);
        const suffix = detail ? ` (${detail})` : "";
        showFormError(
          `送信できませんでした。入力内容を確認して、もう一度お試しください。${suffix}`,
          `We couldn't send your message. Please check your entries and try again.${suffix}`
        );
        return;
      }

      contactForm.reset();
      contactForm.classList.add("hidden");
      if (formSuccess) formSuccess.classList.remove("hidden");
    } catch {
      showFormError(
        "通信エラーが発生しました。ネットワーク接続を確認して、もう一度お試しください。",
        "A network error occurred. Please check your connection and try again."
      );
    } finally {
      isSubmitting = false;
      setSubmitButtonLoading(false);
    }
  });

  contactForm.querySelectorAll("input,select,textarea").forEach(el => {
    const clearFieldError = () => {
      el.classList.remove("error");
      el.removeAttribute("aria-invalid");
      hideFormError();
    };
    el.addEventListener("input", clearFieldError);
    el.addEventListener("change", clearFieldError);
  });
}

/* ================================================================
   INTERACTIVE GLOBE
   Canvas 2D orthographic projection — no external libraries
   ================================================================ */

const GLOBE_LOCATIONS = [
  {
    id:        "japan",
    shortName: "JAPAN",
    lat: 35.0, lon: 137.0,
    name:  { ja: "日本",                        en: "Japan" },
    event: { ja: "よさこい活動",                 en: "Yosakoi Activities" },
    date:  { ja: "約10年間",                     en: "Past 10 years" },
    desc:  {
      ja: "約10年間にわたり、よさこいの踊り手、チーム代表、作品制作、イベント運営として日本各地の祭りや大会に参加してきた。",
      en: "Over 10 years of Yosakoi involvement in Japan — dancer, team leader, choreographer, and event organizer across festivals nationwide."
    },
    photo: "assets/images/IMG_1097.JPG"
  },
  {
    id:        "latrobe",
    shortName: "LATROBE",
    lat: -41.25, lon: 146.41,
    cluster: {
      id: "tasmania",
      shortName: "TAS",
      name: { ja: "タスマニア", en: "Tasmania" }
    },
    name:  { ja: "ラトローブ、タスマニア",        en: "Latrobe, Tasmania" },
    event: { ja: "Japanese ARAWA Festival",      en: "Japanese ARAWA Festival" },
    date:  { ja: "2026年2月",                    en: "February 2026" },
    desc:  {
      ja: "よさこい・和太鼓・書道・折り紙・日本食などを通じて地域の人々が日本文化を体験できる場をつくった。企画から行政調整・運営・出演まですべてを担当。",
      en: "Created a community Japanese culture festival — planning, government liaison, performer coordination, and performance. Yosakoi, Taiko, calligraphy, origami, and Japanese food."
    },
    photo: "assets/images/9bbffecd-32ba-46a4-bfd1-7b8904723f1f.JPG"
  },
  {
    id:        "cairns",
    shortName: "CAIRNS",
    lat: -16.92, lon: 145.77,
    name:  { ja: "ケアンズ、クイーンズランド",     en: "Cairns, Queensland" },
    event: { ja: "WAありがとうフェスティバル",      en: "WA Arigatou Festival" },
    date:  { ja: "2026年5月",                    en: "May 2026" },
    desc:  {
      ja: "初めて観客を巻き込む参加型パフォーマンスを本格実施。年齢・国籍を越えてみんなで踊る景色に感動し、現在の活動の原点となった。",
      en: "First full interactive performance — inviting strangers to dance together. The sight of people of all ages and nationalities moving as one became the origin of everything I do now."
    },
    photo: "assets/images/IMG_0480.JPG"
  },
  {
    id:        "launceston",
    shortName: "LAUNCESTON",
    lat: -41.43, lon: 147.14,
    cluster: {
      id: "tasmania",
      shortName: "TAS",
      name: { ja: "タスマニア", en: "Tasmania" }
    },
    name:  { ja: "ローンセストン、タスマニア",      en: "Launceston, Tasmania" },
    event: { ja: "World Street Eats",            en: "World Street Eats" },
    date:  { ja: "2026年6月",                    en: "June 2026" },
    desc:  {
      ja: "ケアンズの経験を活かし、観客参加型のソーラン節パフォーマンスを実施。子どもたちも輪の中に入り、会場全体で踊った。",
      en: "Built on the Cairns experience with a full interactive Soran Bushi performance. Children and adults danced together on the Launceston streets."
    },
    photo: "assets/images/IMG_1090.JPG"
  }
];

/* ── Globe class ──────────────────────────────────────────────── */
class Globe {
  constructor(canvas) {
    this.canvas    = canvas;
    this.ctx       = canvas.getContext("2d");
    this.locations = GLOBE_LOCATIONS;

    /* Initial orientation: rotY places Australia/Pacific facing the viewer.
       lon 133° (Australia centre) → rotY = −133° in radians = −2.32 */
    this.rotY = -2.32;
    this.rotX = -0.2;

    this.radius = 0;
    this.cx = 0;
    this.cy = 0;
    this.size = 0;

    this.dragging   = false;
    this._didDrag   = false;   /* distinguish click from drag */
    this.lastX = 0;
    this.lastY = 0;
    this.touchStartX = 0;
    this.touchStartY = 0;

    this.autoSpin  = true;
    this.spinSpeed = 0.003;
    this.frame     = 0;
    this.activeId  = null;
    this.expandedClusterId = null;

    this.landPolygons = null;  /* populated after async fetch */

    this._resize();
    this._bindEvents();
    this._tick();
    this._loadLand();
  }

  /* ── Geometry helpers ── */
  _latLon(lat, lon) {
    const phi = lat * Math.PI / 180;
    const lam = lon * Math.PI / 180;
    return {
      x: Math.cos(phi) * Math.sin(lam),
      y: Math.sin(phi),
      z: Math.cos(phi) * Math.cos(lam)
    };
  }

  _rotate(p) {
    const cy = Math.cos(this.rotY), sy = Math.sin(this.rotY);
    const x1 =  p.x * cy + p.z * sy;
    const z1 = -p.x * sy + p.z * cy;
    const cx = Math.cos(this.rotX), sx = Math.sin(this.rotX);
    const y2 =  p.y * cx - z1 * sx;
    const z2 =  p.y * sx + z1 * cx;
    return { x: x1, y: y2, z: z2 };
  }

  _project(p) {
    return {
      x: this.cx + p.x * this.radius,
      y: this.cy - p.y * this.radius,
      visible: p.z > -0.05
    };
  }

  /* ── Resize ── */
  _resize() {
    /*
     * Use the actual CSS-rendered width (respects max-width, media queries).
     * Do NOT set style.width/height — let CSS + aspect-ratio:1 control display.
     * Previously, setting style.height = size while CSS max-width capped style.width
     * caused a non-square canvas on mobile (the squished-globe bug).
     */
    const rect = this.canvas.getBoundingClientRect();
    const size = Math.round(rect.width) || 400;
    const dpr  = Math.min(window.devicePixelRatio || 1, 2);

    this.size = size;
    this.canvas.width  = size * dpr;
    this.canvas.height = size * dpr;

    this.ctx = this.canvas.getContext("2d");
    this.ctx.scale(dpr, dpr);

    this.radius = size * 0.40;
    this.cx     = size / 2;
    this.cy     = size / 2;
  }

  /* ── Land data: fetch Natural Earth 110m from CDN, decode TopoJSON ── */
  async _loadLand() {
    try {
      const res  = await fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json");
      const topo = await res.json();
      this.landPolygons = this._decodeTopo(topo, "land");
    } catch (_) {
      this.landPolygons = [];
    }
  }

  _decodeTopo(topo, objectName) {
    const obj  = topo.objects[objectName];
    const t    = topo.transform;

    /* Decode delta-encoded integer arcs → [lon, lat] in degrees */
    const arcs = topo.arcs.map(arc => {
      let x = 0, y = 0;
      return arc.map(([dx, dy]) => {
        x += dx; y += dy;
        return [x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]];
      });
    });

    const extractRing = indices => {
      const coords = [];
      indices.forEach(i => {
        const src = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
        coords.push(...src);
      });
      return coords;
    };

    const polygons = [];
    (obj.geometries || [obj]).forEach(g => {
      if (!g.arcs) return;
      if (g.type === "Polygon") {
        polygons.push(extractRing(g.arcs[0]));
      } else if (g.type === "MultiPolygon") {
        g.arcs.forEach(rings => polygons.push(extractRing(rings[0])));
      }
    });
    return polygons;
  }

  /* ── Land rendering ── */
  _drawLand() {
    const { ctx, cx, cy, radius, landPolygons } = this;
    if (!landPolygons || !landPolygons.length) return;

    const jumpThreshold = radius * 0.45;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    /* Stroke all coastlines — visible segments only, no fill (avoids all artifacts) */
    ctx.strokeStyle = "rgba(150,220,150,0.8)";
    ctx.lineWidth   = 0.9;
    ctx.beginPath();
    landPolygons.forEach(poly => {
      let penDown = false, prevX = 0, prevY = 0;
      for (let i = 0; i < poly.length; i++) {
        const r = this._rotate(this._latLon(poly[i][1], poly[i][0]));
        if (r.z < 0) { penDown = false; continue; }
        const p = this._project(r);
        if (!penDown || Math.hypot(p.x - prevX, p.y - prevY) > jumpThreshold) {
          ctx.moveTo(p.x, p.y);
          penDown = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
        prevX = p.x; prevY = p.y;
      }
    });
    ctx.stroke();

    ctx.restore();
  }

  /* ── Draw ── */
  _draw() {
    const { ctx, cx, cy, radius, size } = this;
    ctx.clearRect(0, 0, size, size);

    /* Sphere — light source upper-left, bright against dark navy background */
    const grad = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, 0, cx, cy, radius);
    grad.addColorStop(0,    "#4d9fdf");
    grad.addColorStop(0.35, "#1e68bc");
    grad.addColorStop(0.7,  "#0d3f7a");
    grad.addColorStop(1,    "#061428");
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    this._drawLand();
    this._drawGrid();
    this._drawMarkers();

    /* Atmosphere glow — stronger ring so sphere stands out from background */
    const atmo = ctx.createRadialGradient(cx, cy, radius * 0.85, cx, cy, radius * 1.2);
    atmo.addColorStop(0,   "rgba(80,160,255,0)");
    atmo.addColorStop(0.7, "rgba(80,160,255,0.12)");
    atmo.addColorStop(1,   "rgba(120,190,255,0.28)");
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.13, 0, Math.PI * 2);
    ctx.fillStyle = atmo;
    ctx.fill();
  }

  _drawGrid() {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = "rgba(140,200,255,0.22)";
    ctx.lineWidth = 0.5;

    /* Latitude lines */
    [-60, -30, 0, 30, 60].forEach(lat => {
      let first = true;
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 4) {
        const r = this._rotate(this._latLon(lat, lon));
        const p = this._project(r);
        if (!p.visible) { first = true; continue; }
        first ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
        first = false;
      }
      ctx.stroke();
    });

    /* Longitude lines */
    for (let lon = -180; lon < 180; lon += 30) {
      let first = true;
      ctx.beginPath();
      for (let lat = -85; lat <= 85; lat += 4) {
        const r = this._rotate(this._latLon(lat, lon));
        const p = this._project(r);
        if (!p.visible) { first = true; continue; }
        first ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
        first = false;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _projectLatLon(lat, lon) {
    const r = this._rotate(this._latLon(lat, lon));
    const p = this._project(r);
    return { ...p, z: r.z };
  }

  _averageLon(locs) {
    let sin = 0;
    let cos = 0;
    locs.forEach(loc => {
      const rad = loc.lon * Math.PI / 180;
      sin += Math.sin(rad);
      cos += Math.cos(rad);
    });
    return Math.atan2(sin / locs.length, cos / locs.length) * 180 / Math.PI;
  }

  _clusterMeta(locs) {
    const cluster = locs.find(loc => loc.cluster)?.cluster;
    return {
      id: cluster?.id || locs[0].id,
      shortName: cluster?.shortName || locs[0].shortName,
      name: cluster?.name || locs[0].name
    };
  }

  _expandedAngles(count) {
    if (count === 1) return [Math.PI / 2];

    const start = Math.PI * 0.86;
    const end = Math.PI * 0.14;
    return Array.from({ length: count }, (_, i) => {
      const t = count === 1 ? 0.5 : i / (count - 1);
      return start + (end - start) * t;
    });
  }

  _expandedLabelSides(count) {
    if (count === 2) return ["top", "bottom"];
    if (count === 3) return ["top", "bottom", "top"];
    return [];
  }

  _keepInsideGlobe(x, y, padding = 12) {
    const dx = x - this.cx;
    const dy = y - this.cy;
    const dist = Math.hypot(dx, dy);
    const max = this.radius - padding;

    if (dist <= max || dist === 0) return { x, y };

    const scale = max / dist;
    return {
      x: this.cx + dx * scale,
      y: this.cy + dy * scale
    };
  }

  _markerItems() {
    const groups = new Map();

    this.locations.forEach(loc => {
      const key = loc.cluster?.id ? `cluster:${loc.cluster.id}` : `loc:${loc.id}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(loc);
    });

    const items = [];

    groups.forEach(locs => {
      const clusterId = locs[0].cluster?.id;
      const isCluster = Boolean(clusterId && locs.length > 1);

      if (!isCluster) {
        const p = this._projectLatLon(locs[0].lat, locs[0].lon);
        if (!p.visible) return;

        items.push({
          type: "location",
          id: locs[0].id,
          loc: locs[0],
          x: p.x,
          y: p.y
        });
        return;
      }

      const meta = this._clusterMeta(locs);
      const anchorLat = locs.reduce((sum, loc) => sum + loc.lat, 0) / locs.length;
      const anchorLon = this._averageLon(locs);
      const anchor = this._projectLatLon(anchorLat, anchorLon);
      if (!anchor.visible) return;

      const expanded = this.expandedClusterId === clusterId;
      if (!expanded) {
        items.push({
          type: "cluster",
          id: `cluster:${clusterId}`,
          clusterId,
          locs,
          meta,
          x: anchor.x,
          y: anchor.y
        });
        return;
      }

      items.push({
        type: "cluster-anchor",
        id: `cluster:${clusterId}`,
        clusterId,
        locs,
        meta,
        x: anchor.x,
        y: anchor.y
      });

      const spread = Math.min(64, Math.max(44, this.radius * 0.22));
      const angles = this._expandedAngles(locs.length);
      const labelSides = this._expandedLabelSides(locs.length);

      locs.forEach((loc, i) => {
        const angle = angles[i];
        const p = this._keepInsideGlobe(
          anchor.x + Math.cos(angle) * spread,
          anchor.y + Math.sin(angle) * spread
        );

        items.push({
          type: "location",
          id: loc.id,
          loc,
          clusterId,
          clusterSize: locs.length,
          expanded: true,
          anchorX: anchor.x,
          anchorY: anchor.y,
          labelSide: labelSides[i] || (Math.sin(angle) > 0.25 ? "bottom" : "top"),
          x: p.x,
          y: p.y
        });
      });
    });

    return items;
  }

  _drawMarkers() {
    const ctx   = this.ctx;
    const pulse = 0.5 + 0.5 * Math.sin(this.frame * 0.05);
    const items = this._markerItems();

    ctx.save();
    ctx.strokeStyle = "rgba(245,200,66,0.45)";
    ctx.lineWidth = 1.2;
    items.forEach(item => {
      if (!item.expanded) return;
      ctx.beginPath();
      ctx.moveTo(item.anchorX, item.anchorY);
      ctx.lineTo(item.x, item.y);
      ctx.stroke();
    });
    ctx.restore();

    items.forEach(item => {
      if (item.type === "cluster" || item.type === "cluster-anchor") {
        this._drawClusterMarker(item, pulse);
      } else {
        this._drawLocationMarker(item, pulse);
      }
    });
  }

  _drawClusterMarker(item, pulse) {
    const ctx = this.ctx;
    const active = this.activeId === item.id;
    const expanded = item.type === "cluster-anchor";
    const dot = expanded ? 8 : active ? 16 : 14;

    const glowR = dot * (2.2 + pulse * (active ? 1.2 : 0.7));
    const glow  = ctx.createRadialGradient(item.x, item.y, 0, item.x, item.y, glowR);
    glow.addColorStop(0, "rgba(212,168,67,0.58)");
    glow.addColorStop(1, "rgba(212,168,67,0)");
    ctx.beginPath();
    ctx.arc(item.x, item.y, glowR, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(item.x, item.y, dot * (expanded ? 1.55 : 1.75), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(245,200,66,${0.42 + pulse * 0.28})`;
    ctx.lineWidth = expanded ? 1 : 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(item.x, item.y, dot, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#f5c842" : "#d4a843";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.82)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${expanded ? 8 : 12}px system-ui,sans-serif`;
    ctx.fillStyle = "#07162a";
    ctx.fillText(expanded ? item.meta.shortName : String(item.locs.length), item.x, item.y + 0.5);
    ctx.restore();

    if (expanded) return;

    ctx.save();
    ctx.textAlign    = "center";
    ctx.font         = `bold ${active ? 11 : 10}px system-ui,sans-serif`;
    ctx.fillStyle    = active ? "#f5c842" : "rgba(255,255,255,0.92)";
    ctx.shadowColor  = "rgba(0,0,0,0.9)";
    ctx.shadowBlur   = 5;
    ctx.fillText(`${item.meta.shortName} x${item.locs.length}`, item.x, item.y - dot - 9);
    ctx.restore();
  }

  _drawLocationMarker(item, pulse) {
    const ctx = this.ctx;
    const loc = item.loc;
    const active = this.activeId === loc.id;
    const dot = active ? 10 : item.expanded ? 8 : 7;

    const glowR = dot * (2.2 + pulse * (active ? 1.4 : 0.8));
    const glow  = ctx.createRadialGradient(item.x, item.y, 0, item.x, item.y, glowR);
    glow.addColorStop(0, "rgba(212,168,67,0.55)");
    glow.addColorStop(1, "rgba(212,168,67,0)");
    ctx.beginPath();
    ctx.arc(item.x, item.y, glowR, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(item.x, item.y, dot * 1.9, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(212,168,67,${0.3 + pulse * 0.3})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(item.x, item.y, dot, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#f5c842" : "#d4a843";
    ctx.fill();
    ctx.strokeStyle = active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.textAlign    = "center";
    ctx.font         = `bold ${active ? 11 : 10}px system-ui,sans-serif`;
    ctx.fillStyle    = active ? "#f5c842" : "rgba(255,255,255,0.9)";
    ctx.shadowColor  = "rgba(0,0,0,0.9)";
    ctx.shadowBlur   = 5;

    const labelOffset = dot + 7;
    if (item.expanded && item.clusterSize > 3 && !active) {
      ctx.restore();
      return;
    }

    const labelY = item.labelSide === "bottom"
      ? item.y + labelOffset + 10
      : item.y - labelOffset;
    ctx.fillText(loc.shortName, item.x, labelY);
    ctx.restore();
  }

  /* ── Animation loop ── */
  _tick() {
    if (this.autoSpin && !this.dragging) {
      this.rotY += this.spinSpeed;
    }
    this.frame++;
    this._draw();
    requestAnimationFrame(() => this._tick());
  }

  _activateMarker(item) {
    if (item.type === "cluster" || item.type === "cluster-anchor") {
      this.expandedClusterId = item.clusterId;
      this.activeId = item.id;
      showGlobePopup(item);
      return;
    }

    this.expandedClusterId = item.clusterId || null;
    this.activeId = item.loc.id;
    showGlobePopup(item.loc);
  }

  activateLocation(id) {
    const loc = this.locations.find(item => item.id === id);
    if (!loc) return;

    this.expandedClusterId = loc.cluster?.id || null;
    this.activeId = loc.id;
    showGlobePopup(loc);
  }

  /* ── Hit test: returns marker item if click is within HIT_R pixels ── */
  _hitTest(x, y) {
    const HIT_R = 44;   /* generous hit area, especially important on mobile */
    let best  = null;
    let bestD = Infinity;

    this._markerItems().forEach(item => {
      const d = Math.hypot(x - item.x, y - item.y);
      const itemHitR = item.type === "cluster" ? 48 : HIT_R;
      if (d < itemHitR && d < bestD) {
        bestD = d;
        best = item;
      }
    });
    return best;
  }

  /* Convert a mouse/touch clientX/Y into canvas CSS-pixel coordinates */
  _toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    /* If canvas CSS size matches rect size scaleF = 1; handles CSS-scaled canvases */
    const scaleF = this.size / rect.width;
    return {
      x: (clientX - rect.left) * scaleF,
      y: (clientY - rect.top)  * scaleF
    };
  }

  /* ── Event bindings ── */
  _bindEvents() {
    const c = this.canvas;

    /* ── Mouse ── */
    c.addEventListener("mousedown", e => {
      this.dragging = true;
      this._didDrag = false;
      this.autoSpin = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener("mousemove", e => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this._didDrag = true;
      this.rotY += dx * 0.008;
      this.rotX += dy * 0.008;
      this.rotX  = Math.max(-1.3, Math.min(1.3, this.rotX));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener("mouseup", () => {
      this.dragging = false;
      clearTimeout(this._resumeTimer);
      this._resumeTimer = setTimeout(() => { this.autoSpin = true; }, 3000);
    });

    c.addEventListener("click", e => {
      /* Ignore if this was a drag (not a clean click) */
      if (this._didDrag) { this._didDrag = false; return; }
      const { x, y } = this._toCanvasCoords(e.clientX, e.clientY);
      const item = this._hitTest(x, y);
      if (item) this._activateMarker(item);
    });

    /* ── Touch ── */
    c.addEventListener("touchstart", e => {
      this.dragging = true;
      this.autoSpin = false;
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
      this.lastX = this.touchStartX;
      this.lastY = this.touchStartY;
    }, { passive: true });

    c.addEventListener("touchmove", e => {
      if (!this.dragging) return;
      const dx = e.touches[0].clientX - this.lastX;
      const dy = e.touches[0].clientY - this.lastY;
      this.rotY += dx * 0.01;
      this.rotX += dy * 0.01;
      this.rotX  = Math.max(-1.3, Math.min(1.3, this.rotX));
      this.lastX = e.touches[0].clientX;
      this.lastY = e.touches[0].clientY;
    }, { passive: true });

    c.addEventListener("touchend", e => {
      this.dragging = false;
      clearTimeout(this._resumeTimer);
      this._resumeTimer = setTimeout(() => { this.autoSpin = true; }, 3000);

      /* Only trigger popup if it was a tap (tiny movement), not a drag */
      const t  = e.changedTouches[0];
      const dx = t.clientX - this.touchStartX;
      const dy = t.clientY - this.touchStartY;
      if (Math.hypot(dx, dy) < 12) {
        const { x, y } = this._toCanvasCoords(t.clientX, t.clientY);
        const item = this._hitTest(x, y);
        if (item) this._activateMarker(item);
      }
    }, { passive: true });

    /* ── Resize ── */
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this._resize(), 120);
    });
  }
}

/* ── Globe popup helpers ──────────────────────────────────────── */
let _activeGlobeLoc = null;

function showGlobePopup(loc) {
  _activeGlobeLoc = loc;
  const popup = document.getElementById("globe-popup");
  if (!popup) return;

  if (loc.locs?.length) {
    showGlobeClusterPopup(loc);
  } else {
    showGlobeLocationPopup(loc);
  }

  popup.classList.remove("hidden");

  /* On mobile: scroll popup into view */
  if (window.innerWidth < 1080) {
    setTimeout(() => popup.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  }
}

function showGlobeLocationPopup(loc) {
  const eventList = document.getElementById("popup-event-list");
  const popupDesc = document.getElementById("popup-desc");

  document.getElementById("popup-photo").src  = loc.photo;
  document.getElementById("popup-photo").alt  = loc.event[currentLang];
  document.getElementById("popup-date").textContent  = loc.date[currentLang];
  document.getElementById("popup-event").textContent = loc.event[currentLang];
  document.getElementById("popup-place").textContent = loc.name[currentLang];

  popupDesc.textContent = loc.desc[currentLang];
  popupDesc.hidden = false;

  if (eventList) {
    eventList.innerHTML = "";
    eventList.hidden = true;
  }
}

function showGlobeClusterPopup(cluster) {
  const eventList = document.getElementById("popup-event-list");
  const popupDesc = document.getElementById("popup-desc");
  const places = cluster.locs.map(loc => loc.name[currentLang].split("、")[0].split(",")[0]).join(" / ");

  document.getElementById("popup-photo").src = cluster.locs[0].photo;
  document.getElementById("popup-photo").alt = cluster.meta.name[currentLang];
  document.getElementById("popup-date").textContent = currentLang === "ja"
    ? `${cluster.locs.length}件の活動`
    : `${cluster.locs.length} Activities`;
  document.getElementById("popup-event").textContent = cluster.meta.name[currentLang];
  document.getElementById("popup-place").textContent = places;

  popupDesc.hidden = true;
  popupDesc.textContent = "";

  if (!eventList) return;

  eventList.innerHTML = "";
  eventList.hidden = false;

  cluster.locs.forEach(loc => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `popup-event-item${loc.id === window.globe?.activeId ? " is-active" : ""}`;
    button.innerHTML = `
      <img class="popup-event-thumb" src="${loc.photo}" alt="">
      <span class="popup-event-copy">
        <span class="popup-event-date">${loc.date[currentLang]}</span>
        <span class="popup-event-title">${loc.event[currentLang]}</span>
        <span class="popup-event-place">${loc.name[currentLang]}</span>
      </span>
    `;
    button.addEventListener("click", () => {
      if (window.globe) {
        window.globe.activateLocation(loc.id);
      } else {
        showGlobePopup(loc);
      }
    });
    eventList.appendChild(button);
  });
}

function refreshGlobePopup() {
  if (_activeGlobeLoc) showGlobePopup(_activeGlobeLoc);
}

const popupClose = document.getElementById("popup-close");
if (popupClose) {
  popupClose.addEventListener("click", () => {
    document.getElementById("globe-popup").classList.add("hidden");
    _activeGlobeLoc = null;
    if (window.globe) {
      window.globe.activeId = null;
      window.globe.expandedClusterId = null;
    }
  });
}

/* ── Init globe ───────────────────────────────────────────────── */
const globeCanvas = document.getElementById("globe-canvas");
if (globeCanvas) {
  /* Double RAF: first frame finishes layout, second frame is safe to read getBoundingClientRect */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.globe = new Globe(globeCanvas);
    });
  });
}

/* ── Hero video: enforce autoplay for mobile Safari ─────────────── */
const heroVideo = document.querySelector(".hero-video");
if (heroVideo) {
  heroVideo.muted        = true;
  heroVideo.defaultMuted = true;

  const tryPlay = () => heroVideo.play().catch(() => {});

  // Call play() immediately — iOS Safari starts loading and plays when ready.
  // Do NOT wait for loadeddata: iOS ignores preload="auto" and the event never fires.
  tryPlay();

  // Belt-and-suspenders: also try on these events in case play() resolves before load
  heroVideo.addEventListener("canplay",        tryPlay, { once: true });
  heroVideo.addEventListener("loadedmetadata", tryPlay, { once: true });

  // Last resort: first user touch triggers play if Low Power Mode blocked autoplay
  document.addEventListener("touchstart", tryPlay, { once: true, passive: true });
}
