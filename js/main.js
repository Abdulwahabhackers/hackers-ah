/* ============================================================
   المحرك الرئيسي — HACKERS AH
   الوضع الليلي/النهاري، تعدد اللغات، الآلة الكاتبة، خلفية المصفوفة،
   القائمة، العدادات، الأكورديون، النسخ، التقدم، الظهور عند التمرير
   ============================================================ */
(() => {
  "use strict";

  /* ===== أدوات مساعدة ===== */
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasIO = "IntersectionObserver" in window;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /* ===== اللغة ===== */
  let lang = root.lang === "en" ? "en" : "ar";
  const langBtn = $("#langToggle"), langLabel = $("#langLabel");
  function applyLang(l) {
    lang = l;
    const dict = I18N[l];
    root.lang = l;
    root.dir = l === "ar" ? "rtl" : "ltr";
    $$("[data-i18n]").forEach(el => { const k = el.dataset.i18n; if (dict[k] !== undefined) el.textContent = dict[k]; });
    $$("[data-i18n-attr]").forEach(el => {
      el.dataset.i18nAttr.split(";").forEach(pair => {
        const [attr, key] = pair.split(":");
        if (dict[key] !== undefined) el.setAttribute(attr, dict[key]);
      });
    });
    document.title = dict["meta.title"];
    const md = $('meta[name="description"]');
    if (md) md.setAttribute("content", dict["meta.desc"]);
    if (langLabel) langLabel.textContent = l === "ar" ? "EN" : "عربي";
    store.set("ah-lang", l);
    restartTyping();
  }
  if (langBtn) langBtn.addEventListener("click", () => applyLang(lang === "ar" ? "en" : "ar"));

  /* ===== السمة (ليلي / نهاري) ===== */
  const themeBtn = $("#themeToggle"), metaTheme = $("#metaTheme");
  function applyTheme(t) {
    root.dataset.theme = t;
    store.set("ah-theme", t);
    if (themeBtn) themeBtn.setAttribute("aria-pressed", String(t === "dark"));
    if (metaTheme) metaTheme.setAttribute("content", t === "dark" ? "#04060c" : "#f2f6fb");
    window.dispatchEvent(new CustomEvent("ah:theme"));
  }
  if (themeBtn) themeBtn.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark"));

  /* ===== قائمة الجوال ===== */
  const menuBtn = $("#menuBtn"), navMenu = $("#navMenu");
  function closeMenu() {
    if (!navMenu) return;
    navMenu.classList.remove("open");
    document.body.classList.remove("no-scroll");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }
  if (menuBtn && navMenu) {
    menuBtn.addEventListener("click", () => {
      const open = navMenu.classList.toggle("open");
      document.body.classList.toggle("no-scroll", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    $$(".nav-link", navMenu).forEach(a => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
    window.addEventListener("resize", () => { if (innerWidth > 900) closeMenu(); });
  }

  /* ===== شريط التقدم + حالة الشريط العلوي + زر الأعلى ===== */
  const progress = $("#progress"), navbar = $("#navbar"), toTop = $("#toTop");
  let ticking = false;
  function onScroll() {
    const y = scrollY;
    const max = document.body.scrollHeight - innerHeight;
    if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    if (navbar) navbar.classList.toggle("scrolled", y > 10);
    if (toTop) toTop.classList.toggle("show", y > 600);
    ticking = false;
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  if (toTop) toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ===== الظهور عند التمرير ===== */
  const revealEls = $$(".reveal");
  revealEls.forEach(el => { if (el.dataset.delay) el.style.transitionDelay = el.dataset.delay + "ms"; });
  if (reduceMotion || !hasIO) {
    revealEls.forEach(el => el.classList.add("visible"));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  }

  /* ===== العدادات ===== */
  function runCounter(el) {
    const target = parseInt(el.dataset.target, 10) || 0;
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = target + suffix; return; }
    const t0 = performance.now(), D = 1500;
    (function step(now) {
      const p = Math.min((now - t0) / D, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  const counters = $$(".stat-value");
  if (hasIO && !reduceMotion) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.5 });
    counters.forEach(el => cio.observe(el));
  } else {
    counters.forEach(runCounter);
  }

  /* ===== الأكورديون (الأسئلة الشائعة) ===== */
  $$(".faq-q").forEach(btn => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const wasOpen = item.classList.contains("open");
      $$(".faq-item.open").forEach(i => { i.classList.remove("open"); $(".faq-q", i).setAttribute("aria-expanded", "false"); });
      if (!wasOpen) { item.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ===== نسخ الأرقام + الإشعار ===== */
  const toast = $("#toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; }
    catch (e) {
      try {
        const ta = document.createElement("textarea");
        ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand("copy"); ta.remove(); return ok;
      } catch (_) { return false; }
    }
  }
  $$(".copy-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const ok = await copyText(btn.dataset.copy || "");
      showToast(I18N[lang][ok ? "toast.copied" : "toast.fail"]);
      if (ok) { btn.classList.add("copied"); setTimeout(() => btn.classList.remove("copied"), 1600); }
    });
  });

  /* ===== الآلة الكاتبة ===== */
  const typedEl = $("#typed");
  let typeTimer = null;
  function restartTyping() {
    if (!typedEl) return;
    clearTimeout(typeTimer);
    const lines = TYPING[lang];
    if (reduceMotion) { typedEl.textContent = lines[0]; return; }
    let li = 0, ci = 0, deleting = false;
    (function tick() {
      const line = lines[li];
      typedEl.textContent = line.slice(0, ci);
      let wait = deleting ? 26 : 55;
      if (!deleting && ci === line.length) { wait = 1700; deleting = true; }
      else if (deleting && ci === 0) { deleting = false; li = (li + 1) % lines.length; wait = 350; }
      else { ci += deleting ? -1 : 1; }
      typeTimer = setTimeout(tick, wait);
    })();
  }

  /* ===== خلفية المصفوفة (Canvas) ===== */
  const canvas = $("#matrix");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const FS = 14;
    const CH = "01<>[]{}#$%&*+=/AHKERS";
    let w = 0, h = 0, cols = 0, drops = [], timer = null, heroVisible = true;
    const colors = () => {
      const cs = getComputedStyle(root);
      return { bg: cs.getPropertyValue("--bg").trim(), fg: cs.getPropertyValue("--primary").trim(), head: cs.getPropertyValue("--accent").trim() };
    };
    let C = colors();
    /* تحويل لون سداسي إلى rgba بشفافية محددة */
    const hexA = (hex, a) => {
      hex = hex.replace("#", "");
      if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
      const n = parseInt(hex, 16);
      return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
    };
    function resize() {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
      cols = Math.ceil(w / FS);
      drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -40));
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, w, h);
      if (reduceMotion) staticFrame();
    }
    /* إطار ثابت لمن يفضّل تقليل الحركة */
    function staticFrame() {
      ctx.font = FS + "px monospace";
      ctx.fillStyle = hexA(C.fg, 0.15);
      for (let i = 0; i < cols; i += 2)
        for (let j = 0; j < h / FS; j += 3)
          ctx.fillText(CH[(i + j) % CH.length], i * FS, j * FS);
    }
    function frame() {
      ctx.fillStyle = hexA(C.bg, 0.08); ctx.fillRect(0, 0, w, h);
      ctx.font = FS + "px monospace";
      for (let i = 0; i < cols; i++) {
        const ch = CH[Math.floor(Math.random() * CH.length)];
        const x = i * FS, y = drops[i] * FS;
        ctx.fillStyle = Math.random() < 0.06 ? C.head : hexA(C.fg, 0.8);
        ctx.fillText(ch, x, y);
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    }
    const start = () => { if (!timer && !reduceMotion) timer = setInterval(frame, 50); };
    const stop = () => { clearInterval(timer); timer = null; };
    resize();
    addEventListener("resize", debounce(resize, 200));
    window.addEventListener("ah:theme", () => { C = colors(); resize(); });
    if (hasIO) {
      new IntersectionObserver(([e]) => {
        heroVisible = e.isIntersecting;
        heroVisible && !document.hidden ? start() : stop();
      }, { threshold: 0.05 }).observe($("#home"));
    } else { start(); }
    document.addEventListener("visibilitychange", () => { document.hidden ? stop() : (heroVisible && start()); });
  }

  /* ===== تمييز رابط القسم النشط ===== */
  const navLinks = $$(".nav-link");
  if (hasIO && navLinks.length) {
    const sio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(s => sio.observe(s));
  }

  /* ===== سنة التذييل + إخفاء شاشة التحميل ===== */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
  const hidePreloader = () => document.body.classList.add("loaded");
  addEventListener("load", hidePreloader);
  setTimeout(hidePreloader, 2600); // شبكة أمان لو تأخر تحميل مورد خارجي

  /* ===== التهيئة النهائية ===== */
  applyTheme(root.dataset.theme || "dark");
  applyLang(lang);
  onScroll();
})();
