(() => {
  "use strict";
  document.documentElement.classList.add("js");

  const C = window.COLLECTIONS;
  const page = document.body.dataset.page;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + (+n || 0).toFixed(2) + " USD";
  let imgCache = {};
  const src = (x) => (!x ? "" : imgCache[x] || (x.startsWith("data:") || x.includes("/") ? x : "img/" + x + ".jpg"));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------------- Design state ----------------
     defaults  <- products.js + the values below
     published <- design.json in the site folder (what everyone sees)
     local     <- edits made with "Edit shop", saved in this browser only */

  const DEFAULTS = {
    shop: { ...window.SHOP },
    theme: {
      page: "#f5e6ea",
      header: "#fbf7f7",
      text: "#000000",
      accent: "#c2255c",
      radius: 0,
      ratio: "4 / 5",
      hero: "big",
      loaderBg: "",
      loaderText: "",
      loaderSub: "",
      loaderFont: "",
      loaderWeight: 400,
      loaderSpeed: 1,
      loaderEvery: false,
      heading: "Geist Serif",
      body: "Geist",
    },
    text: {
      announce: "Free shipping on orders over $150",
      heroLine: "Winter 2026. Ruffles, pleats, cropped knits and sets made for the stage.",
      heroButton: "Shop new arrivals",
      newTitle: "New Arrivals",
      viewAll: "View all",
      bestTitle: "Best Sellers",
      shopTitle: "Shop all",
      seeAll: "See everything",
      bestLink: "See all best sellers",
      noteTitle: "I started this store because I love KATSEYE and felt inspired to make my own collection.",
      noteLine1: "Go Yoonchae!",
      noteLine2: "Riley",
      stageTitle: "Look book",
      lookbookLine: "",
      stageLink: "See all Big/Little",
      footerLine: "Picked and shipped by Riley. Small batches, lots of pink.",
      loaderTitle: "",
      loaderLine: "",
    },
    images: {
      hero1: "img/mvJ2xG6u-rY.jpg",
      hero2: "img/nO_9U2jTxgQ.jpg",
      hero3: "img/y_UeciTWris.jpg",
      lookbook: [],
    },
    products: clone(window.PRODUCTS),
  };

  function merge(...layers) {
    const out = clone(DEFAULTS);
    for (let l of layers) {
      if (!l || typeof l !== "object") continue;
      l = clone(l); // never share arrays with the live copy, or edits leak into it
      for (const k of ["shop", "theme", "text", "images"]) if (l[k]) Object.assign(out[k], l[k]);
      if (Array.isArray(l.products)) out.products = l.products;
    }
    return out;
  }

  // tiny IndexedDB key/value store (holds photos, so localStorage is too small)
  const db = new Promise((res, rej) => {
    if (!("indexedDB" in window)) return rej();
    const r = indexedDB.open("gnarly-shop", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const idb = (mode, fn) =>
    db.then((d) => new Promise((res, rej) => {
      const t = d.transaction("kv", mode);
      const q = fn(t.objectStore("kv"));
      t.oncomplete = () => res(q && q.result);
      t.onerror = () => rej(t.error);
    }));
  const store = {
    get: (k) => idb("readonly", (s) => s.get(k)).catch(() => null),
    set: (k, v) => idb("readwrite", (s) => s.put(v, k)),
    del: (k) => idb("readwrite", (s) => s.delete(k)),
  };

  let state, published;
  const pubVersion = () => (published && published.version) || "";
  const P = () => state.products;
  const S = () => state.shop;
  const bySlug = (s) => P().find((p) => p.slug === s);
  const inTag = (t) => (t === "all" ? P().slice() : P().filter((p) => (p.tags || []).includes(t)));
  const collLabel = (k) => (C.find((c) => c.key === k) || C[0]).label;

  /* ---------------- Theme ---------------- */

  const FONTS = {
    heading: ["Geist Serif", "Playfair Display", "Fraunces", "DM Serif Display", "Instrument Serif", "Bodoni Moda", "Cormorant Garamond", "Gloock", "Unbounded", "Syne", "Bricolage Grotesque", "Geist"],
    body: ["Geist", "Inter", "DM Sans", "Nunito", "Quicksand", "Work Sans", "Manrope"],
  };
  const loaded = new Set(["Geist Serif", "Geist"]);
  function loadFont(name) {
    if (!name || loaded.has(name)) return;
    loaded.add(name);
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=" + name.replace(/ /g, "+") + ":wght@300..700&display=swap";
    l.onerror = () => { // static fonts reject a weight range
      l.href = "https://fonts.googleapis.com/css2?family=" + name.replace(/ /g, "+") + "&display=swap";
      l.onerror = null;
    };
    document.head.appendChild(l);
  }

  function applyTheme() {
    const t = state.theme;
    const r = document.documentElement.style;
    r.setProperty("--blush", t.page);
    r.setProperty("--bone", t.header);
    r.setProperty("--ink", t.text);
    r.setProperty("--oxblood", t.accent);
    r.setProperty("--radius", t.radius + "px");
    r.setProperty("--ratio", t.ratio);
    document.documentElement.dataset.hero = t.hero || "big";
    loadFont(t.heading);
    loadFont(t.body);
    r.setProperty("--serif", `"${t.heading}", Georgia, serif`);
    r.setProperty("--sans", `"${t.body}", system-ui, sans-serif`);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = t.page;
  }

  /* ---------------- Text + images ---------------- */

  function splitWords(text) {
    let i = 0;
    return String(text)
      .split(" ")
      .map((w) => `<span class="word">${[...w].map((ch) => `<span class="ch" style="--i:${i++}">${esc(ch)}</span>`).join("")}</span>`)
      .join(" ");
  }

  function applyText(skip) {
    $$("[data-k]").forEach((el) => {
      if (el === skip) return;
      const v = state.text[el.dataset.k];
      if (v !== undefined && el.textContent !== v) el.textContent = v;
    });
    $$("[data-shop-name]").forEach((el) => (el.textContent = S().name));
    const ht = $(".hero-title");
    if (ht && ht.dataset.name !== S().name) {
      ht.innerHTML = splitWords(S().name);
      ht.dataset.name = S().name;
      const longest = Math.max(...String(S().name).split(" ").map((w) => w.length), 1);
      ht.style.setProperty("--longest", longest);
    }

    if (page === "home") document.title = S().name;
  }

  function applyImages() {
    $$("[data-img]").forEach((el) => {
      const v = src(state.images[el.dataset.img]);
      if (v && el.getAttribute("src") !== v) el.src = v;
    });
  }

  const icon = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 7h14l-1 13H6L5 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>',
    chev: '<svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="m1 1 4 4 4-4"/></svg>',
  };

  // categories: the kinds of things she sells, only the ones with something in them.
  // "New" and "Best seller" are badges on the cards, not places to go.
  const BADGES = ["all", "new", "best"];
  const cats = () => C.filter((c) => !BADGES.includes(c.key) && inTag(c.key).length);

  /* ---------------- Shell ---------------- */

  function shell() {
    const here = new URLSearchParams(location.search).get("c");
    const cur = (k) => (page === "collection" && here === k ? ' aria-current="page"' : "");

    document.body.insertAdjacentHTML(
      "afterbegin",
      `<a class="visually-hidden" href="#main">Skip to content</a>
      <div class="announce" data-k="announce"></div>
      <header class="site-header">
        <div class="wrap header-row">
          <button class="icon-btn menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="nav">${icon.menu}</button>
          <a class="wordmark" href="index.html" data-shop-name></a>
          <nav class="nav" id="nav" aria-label="Main">
            <button class="icon-btn nav-close" aria-label="Close menu">${icon.close}</button>
            <a href="collection.html?c=all"${cur("all")}>Shop all</a>
            ${cats().slice(0, 5).map((c) => `<a href="collection.html?c=${c.key}"${cur(c.key)}>${c.label}</a>`).join("")}
          </nav>
          <div class="header-icons">
            <button class="icon-btn" data-open="search" aria-label="Search">${icon.search}</button>
            <button class="icon-btn" data-open="cart" aria-label="Cart">${icon.bag}<span class="cart-count" aria-live="polite"></span></button>
          </div>
        </div>
      </header>`
    );

    document.body.insertAdjacentHTML(
      "beforeend",
      `<footer class="site-footer">
        <div class="wrap">
          <div class="foot-grid">
            <div>
              <p class="foot-mark" data-shop-name></p>
              <p data-k="footerLine"></p>
            </div>
            <div>
              <h3>Shop</h3>
              <a href="collection.html?c=all">Shop all</a>
              ${cats().map((c) => `<a href="collection.html?c=${c.key}">${c.label}</a>`).join("")}
            </div>
            <div>
              <h3>Help</h3>
              <a href="#" data-note="ship">Shipping</a>
              <a href="#" data-note="returns">Returns</a>
              <a href="#" data-note="sizing">Sizing</a>
            </div>
          </div>
          <div class="foot-legal">
            <span>&copy; 2026 <span data-shop-name></span></span>
            <span>Photos from <a href="https://unsplash.com" rel="noopener">Unsplash</a>, see credits.txt</span>
          </div>
        </div>
      </footer>
      <div class="scrim"></div>
      <aside class="drawer" aria-label="Cart" aria-hidden="true">
        <div class="drawer-head">
          <h2>Your cart</h2>
          <button class="icon-btn" data-close aria-label="Close cart">${icon.close}</button>
        </div>
        <div class="ship-bar"><span class="ship-text"></span><div class="ship-track"><i></i></div></div>
        <div class="drawer-items"></div>
        <div class="drawer-foot">
          <div class="subtotal"><span>Subtotal</span><span class="sub-val"></span></div>
          <small>Taxes and shipping calculated at checkout.</small>
          <button class="btn btn-block" data-checkout>Check out</button>
        </div>
      </aside>
      <div class="search" aria-hidden="true">
        <div class="wrap">
          <div class="search-row">
            <label class="visually-hidden" for="q">Search the shop</label>
            <input id="q" type="search" placeholder="${esc(S().searchHint || "Search the shop")}" autocomplete="off">
            <button class="icon-btn" data-close aria-label="Close search">${icon.close}</button>
          </div>
          <div class="search-results"></div>
        </div>
      </div>
      <div class="toast" role="status"></div>`
    );

    const nav = $("#nav");
    const menuBtn = $(".menu-btn");
    menuBtn.addEventListener("click", () => openLayer("nav"));
    $(".nav-close").addEventListener("click", closeLayers);

    $$("[data-open]").forEach((b) => b.addEventListener("click", () => openLayer(b.dataset.open)));
    $$("[data-close]").forEach((b) => b.addEventListener("click", closeLayers));
    $(".scrim").addEventListener("click", closeLayers);
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeLayers());

    const notes = {
      ship: () => `Shipping is free over $${S().freeShipping}. Orders go out in 2 to 4 days.`,
      returns: () => "Returns are accepted within 14 days, unworn with tags.",
      sizing: () => `Message ${S().owner} on Instagram for sizing help.`,
    };
    $$("[data-note]").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        toast(notes[a.dataset.note]());
      })
    );

    $("[data-checkout]").addEventListener("click", checkout);

    const q = $("#q");
    q.addEventListener("input", () => renderSearch(q.value));

    function openLayer(which) {
      closeLayers();
      $(".scrim").classList.add("on");
      document.body.classList.add("locked");
      if (which === "cart") {
        $(".drawer").classList.add("on");
        $(".drawer").setAttribute("aria-hidden", "false");
        setTimeout(() => $(".drawer [data-close]").focus(), 50);
      } else if (which === "search") {
        renderSearch(q.value);
        $(".search").classList.add("on");
        $(".search").setAttribute("aria-hidden", "false");
        setTimeout(() => q.focus(), 80);
      } else if (which === "nav") {
        nav.classList.add("on");
        menuBtn.setAttribute("aria-expanded", "true");
      }
    }
    window.openCart = () => openLayer("cart");
  }

  function closeLayers() {
    $(".scrim")?.classList.remove("on");
    document.body.classList.remove("locked");
    $(".drawer")?.classList.remove("on");
    $(".drawer")?.setAttribute("aria-hidden", "true");
    $(".search")?.classList.remove("on");
    $(".search")?.setAttribute("aria-hidden", "true");
    $("#nav")?.classList.remove("on");
    $(".menu-btn")?.setAttribute("aria-expanded", "false");
  }

  function renderSearch(term) {
    const t = term.trim().toLowerCase();
    const box = $(".search-results");
    const hits = t
      ? P().filter((p) => [p.name, p.blurb, p.fabric, (p.tags || []).join(" ")].join(" ").toLowerCase().includes(t))
      : inTag("new").slice(0, 6);
    box.innerHTML = hits.length
      ? hits.map((p) => card(p, { quick: false })).join("")
      : `<p class="search-empty">Nothing matches "${esc(term)}". Try cardigan, pleats or set.</p>`;
  }

  let toastTimer;
  function toast(msg) {
    const t = $(".toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 3200);
  }

  /* ---------------- Cart ---------------- */

  const KEY = "gnarly-cart";
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch { cart = []; }

  function saveCart() {
    localStorage.setItem(KEY, JSON.stringify(cart));
    renderCart();
  }

  function addToCart(slug, size, qty = 1) {
    const line = cart.find((l) => l.slug === slug && l.size === size);
    if (line) line.qty += qty;
    else cart.push({ slug, size, qty });
    saveCart();
    const c = $(".cart-count");
    c.classList.remove("bump");
    void c.offsetWidth;
    c.classList.add("bump");
  }

  function renderCart() {
    cart = cart.filter((l) => bySlug(l.slug));
    const count = cart.reduce((n, l) => n + l.qty, 0);
    const sub = cart.reduce((n, l) => n + bySlug(l.slug).price * l.qty, 0);
    const cc = $(".cart-count");
    cc.textContent = count || "";
    cc.classList.toggle("on", count > 0);

    const fs = +S().freeShipping || 0;
    const left = fs - sub;
    $(".ship-text").textContent = left > 0 ? `You're $${left.toFixed(0)} away from free shipping.` : "Your order ships free.";
    $(".ship-track i").style.transform = `scaleX(${fs ? Math.min(1, sub / fs) : 1})`;
    $(".sub-val").textContent = money(sub);
    $(".drawer-foot").style.display = count ? "" : "none";

    const box = $(".drawer-items");
    if (!count) {
      box.innerHTML = `<div class="drawer-empty"><p>Your cart is empty.</p><a class="btn" href="collection.html?c=new">Shop new arrivals</a></div>`;
      return;
    }
    box.innerHTML = cart
      .map((l, i) => {
        const p = bySlug(l.slug);
        return `<div class="line-item">
          <a href="product.html?p=${p.slug}"><img src="${src(p.images[0])}" alt="${esc(p.name)}"></a>
          <div>
            <h3><a href="product.html?p=${p.slug}">${esc(p.name)}</a></h3>
            <div class="meta">Size ${esc(l.size)}</div>
            <div class="mini-qty">
              <button data-dec="${i}" aria-label="Decrease quantity">&minus;</button>
              <span>${l.qty}</span>
              <button data-inc="${i}" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div class="lp">
            <span class="price">$${(p.price * l.qty).toFixed(2)}</span>
            <button class="remove" data-rm="${i}">Remove</button>
          </div>
        </div>`;
      })
      .join("");

    $$("[data-inc]", box).forEach((b) => b.addEventListener("click", () => { cart[b.dataset.inc].qty++; saveCart(); }));
    $$("[data-dec]", box).forEach((b) =>
      b.addEventListener("click", () => {
        const l = cart[b.dataset.dec];
        if (--l.qty < 1) cart.splice(b.dataset.dec, 1);
        saveCart();
      })
    );
    $$("[data-rm]", box).forEach((b) => b.addEventListener("click", () => { cart.splice(b.dataset.rm, 1); saveCart(); }));
  }

  function checkout() {
    if (S().cartCheckout) return (location.href = S().cartCheckout);
    if (cart.length === 1 && bySlug(cart[0].slug).buy) return (location.href = bySlug(cart[0].slug).buy);
    toast("Checkout isn't connected yet. This is a preview of the shop.");
  }

  /* ---------------- Cards + reveal ---------------- */

  const quickSize = (p) => (p.sizes && p.sizes.length ? p.sizes[Math.min(1, p.sizes.length - 1)] : "One size");

  function card(p, { quick = true } = {}) {
    const alt = (p.images || [])[1];
    const tg = p.tags || [];
    const tag = tg.includes("new") || tg.includes("best")
      ? `<span class="card-tags">${tg.includes("new") ? '<span class="card-tag">New</span>' : ""}${tg.includes("best") ? '<span class="card-tag">Best seller</span>' : ""}</span>`
      : "";
    return `<article class="card-wrap">
      <a class="card" href="product.html?p=${p.slug}" data-slug="${p.slug}">
        <div class="card-media${alt ? " has-alt" : ""}">
          ${tag}
          ${p.images && p.images[0] ? `<img class="main" src="${src(p.images[0])}" alt="${esc(p.name)}" loading="lazy">` : `<span class="no-photo">Photo coming soon</span>`}
          ${alt ? `<img class="alt" src="${src(alt)}" alt="" loading="lazy">` : ""}
          ${quick ? `<button class="card-quick" data-quick="${p.slug}" tabindex="-1">Quick add, size ${esc(quickSize(p))}</button>` : ""}
        </div>
        <h3 class="card-name"><span>${esc(p.name)}</span></h3>
        <div class="price">${money(p.price)}</div>
      </a>
    </article>`;
  }

  function bindQuick(root) {
    $$("[data-quick]", root).forEach((b) =>
      b.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (document.body.classList.contains("editing")) return;
        const p = bySlug(b.dataset.quick);
        addToCart(p.slug, quickSize(p));
        toast(`Added ${p.name}, size ${quickSize(p)}.`);
      })
    );
  }

  let io;
  function reveal(root) {
    const items = $$(".card-wrap", root);
    if (reduced || !("IntersectionObserver" in window) || document.body.classList.contains("editing")) return;
    items.forEach((el) => el.classList.add("reveal"));
    io =
      io ||
      new IntersectionObserver(
        (entries) => {
          let k = 0;
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            en.target.style.setProperty("--d", k++ * 0.09 + "s");
            en.target.classList.add("in");
            io.unobserve(en.target);
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
      );
    items.forEach((el) => io.observe(el));
  }

  function grid(el, list) {
    if (!el) return;
    const sec = el.closest(".section");
    const editing = document.body.classList.contains("editing");
    if (sec && page !== "collection") sec.hidden = !list.length && !editing;
    if (!list.length) {
      el.innerHTML = editing ? `<p class="grid-empty">No products in this section yet. Open a product and pick where it shows up.</p>` : "";
      return;
    }
    el.innerHTML = list.map((p) => card(p)).join("");
    bindQuick(el);
    reveal(el);
  }

  /* ---------------- Loader ---------------- */

  function intro(done, force) {
    const seen = sessionStorage.getItem("gnarly-seen");
    if (!force && (reduced || (seen && !state.theme.loaderEvery))) return done();
    sessionStorage.setItem("gnarly-seen", "1");
    const t = state.theme, x = state.text;
    const l = document.createElement("div");
    l.className = "loader";
    l.setAttribute("aria-hidden", "true");
    if (t.loaderBg) l.style.setProperty("--l-bg", t.loaderBg);
    if (t.loaderText) l.style.setProperty("--l-ink", t.loaderText);
    if (t.loaderSub) l.style.setProperty("--l-sub", t.loaderSub);
    if (t.loaderFont) { loadFont(t.loaderFont); l.style.setProperty("--l-font", `"${t.loaderFont}", Georgia, serif`); }
    if (t.loaderWeight) l.style.setProperty("--l-weight", t.loaderWeight);
    const k = +t.loaderSpeed || 1;
    l.style.setProperty("--l-k", k);
    const title = String(x.loaderTitle || "").trim() || S().name;
    const sub = String(x.loaderLine || "").trim();
    l.innerHTML = `<div class="loader-inner"><div class="loader-mark">${splitWords(title)}</div>${sub ? `<div class="loader-sub">${esc(sub)}</div>` : ""}</div>${sub ? "" : '<div class="loader-line"><i></i></div>'}`;
    document.body.appendChild(l);
    document.body.classList.add("locked");

    const imgs = $$(".hero-media img");
    const ready = Promise.all(imgs.map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; }))));
    const minTime = new Promise((r) => setTimeout(r, 3200 * k));
    Promise.race([Promise.all([ready, minTime]), new Promise((r) => setTimeout(r, 6000 * k))]).then(() => {
      l.classList.add("out");
      document.body.classList.remove("locked");
      setTimeout(done, 450 * k);
      setTimeout(() => l.remove(), 1500 * k);
    });
  }

  /* ---------------- Pages ---------------- */

  let homeCat = "all";

  /* ---------------- Look book ---------------- */

  function lookbook() {
    const box = $("#lb-grid");
    if (!box) return;
    const pics = (state.images.lookbook || []).filter(Boolean);
    const editing = document.body.classList.contains("editing");
    box.closest(".section").hidden = !pics.length && !editing;
    box.innerHTML = pics.length
      ? pics.map((p, i) => `<button type="button" class="lb-item" data-lb="${i}" aria-label="Open photo ${i + 1}"><img src="${src(p)}" alt="" loading="lazy"></button>`).join("")
      : `<p class="grid-empty">No look book photos yet. Add them in Edit shop, Photos.</p>`;
    $$("[data-lb]", box).forEach((b) => b.addEventListener("click", () => {
      if (!document.body.classList.contains("editing")) openLightbox(pics, +b.dataset.lb);
    }));
  }

  function openLightbox(pics, i) {
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-label", "Look book");
    lb.innerHTML = `<img alt="">
      <button type="button" class="lb-close" aria-label="Close">${icon.close}</button>
      ${pics.length > 1 ? `<button type="button" class="lb-prev" aria-label="Previous photo">&#8249;</button><button type="button" class="lb-next" aria-label="Next photo">&#8250;</button><span class="lb-count"></span>` : ""}`;
    const im = $("img", lb);
    const show = (n) => {
      i = (n + pics.length) % pics.length;
      im.src = src(pics[i]);
      const c = $(".lb-count", lb);
      if (c) c.textContent = `${i + 1} / ${pics.length}`;
    };
    const close = () => { lb.classList.remove("on"); document.body.classList.remove("locked"); document.removeEventListener("keydown", key); setTimeout(() => lb.remove(), 300); };
    const key = (e) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); };
    lb.addEventListener("click", (e) => {
      if (e.target.closest(".lb-next")) return show(i + 1);
      if (e.target.closest(".lb-prev")) return show(i - 1);
      if (e.target === lb || e.target.closest(".lb-close")) close();
    });
    let x0 = null;
    lb.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    document.addEventListener("keydown", key);
    document.body.appendChild(lb);
    document.body.classList.add("locked");
    show(i);
    requestAnimationFrame(() => lb.classList.add("on"));
    $(".lb-close", lb).focus();
  }
  const pages = {
    home: {
      init() {
        intro(() => requestAnimationFrame(() => $(".hero").classList.add("go")));
        $("#home-chips")?.addEventListener("click", (e) => {
          const b = e.target.closest("[data-cat]");
          if (!b || b.dataset.cat === homeCat) return;
          homeCat = b.dataset.cat;
          this.draw();
        });
      },
      draw() {
        const fresh = inTag("new");
        grid($("#new-grid"), fresh.slice(0, 4));
        // "View all" only when there are more new things than fit in the row
        const va = $("#new-grid")?.closest(".section")?.querySelector(".view-all");
        if (va) va.hidden = fresh.length <= 4;

        // Shop all: everything, with category buttons that filter right here
        const SHOW = 12;
        const chips = $("#home-chips");
        const list = cats();
        if (!list.some((c) => c.key === homeCat)) homeCat = "all";
        chips.hidden = list.length < 2;
        chips.innerHTML = [{ key: "all", label: "Everything" }, ...list]
          .map((c) => `<button class="chip" data-cat="${c.key}" aria-pressed="${c.key === homeCat}">${esc(c.label)}</button>`).join("");
        const items = inTag(homeCat);
        grid($("#all-grid"), items.slice(0, SHOW));
        const more = $("#all-more");
        if (more) {
          more.hidden = items.length <= SHOW;
          $("a", more).href = `collection.html?c=${homeCat}`;
        }
        lookbook();
      },
    },

    collection: (() => {
      let key, sort = "featured";
      return {
        init() {
          $("main").classList.add("fade");
          key = new URLSearchParams(location.search).get("c") || "all";
          if (!C.some((c) => c.key === key)) key = "all";
          const chips = $(".chips");
          const opts = [C[0], ...(BADGES.includes(key) && key !== "all" ? [C.find((c) => c.key === key)] : []), ...cats()];
          chips.innerHTML = opts.map((c) => `<button class="chip" data-k-coll="${c.key}">${c.label}</button>`).join("");
          chips.addEventListener("click", (e) => {
            const b = e.target.closest(".chip");
            if (!b) return;
            key = b.dataset.kColl;
            history.replaceState(null, "", `?c=${key}`);
            this.draw();
          });
          $("#sort").addEventListener("change", (e) => { sort = e.target.value; this.draw(); });
        },
        draw() {
          document.title = `${collLabel(key)} | ${S().name}`;
          $("#coll-title").textContent = collLabel(key);
          $$(".chip").forEach((b) => b.setAttribute("aria-pressed", b.dataset.kColl === key));
          const list = inTag(key);
          if (sort === "low") list.sort((a, b) => a.price - b.price);
          if (sort === "high") list.sort((a, b) => b.price - a.price);
          if (sort === "az") list.sort((a, b) => a.name.localeCompare(b.name));
          $(".count").textContent = `${list.length} ${list.length === 1 ? "piece" : "pieces"}`;
          grid($("#coll-grid"), list);
        },
      };
    })(),

    product: {
      init() {
        document.body.classList.add("page-bone");
        $("main").classList.add("fade");
      },
      draw() {
        const p = bySlug(new URLSearchParams(location.search).get("p")) || P()[0];
        if (!p) return;
        document.title = `${p.name} | ${S().name}`;
        const firstColl = C.find((c) => !["all", "new", "best"].includes(c.key) && (p.tags || []).includes(c.key)) || C[0];
        const sizes = p.sizes && p.sizes.length ? p.sizes : ["One size"];
        const defaultSize = sizes[Math.min(1, sizes.length - 1)];
        const imgs = (p.images || []).filter(Boolean);
        const many = imgs.length > 1;
        const lines = (x) => String(x || "").split(/\n+/).filter(Boolean);

        $("#pdp").innerHTML = `
          <div class="gallery${many ? "" : " single"}">
            ${many ? `<div class="thumbs">${imgs.map((id, i) => `<button data-i="${i}" aria-current="${i === 0}" aria-label="Show photo ${i + 1}"><img src="${src(id)}" alt=""></button>`).join("")}</div>` : ""}
            <div class="stage">${imgs[0] ? `<img src="${src(imgs[0])}" alt="${esc(p.name)}">` : `<span class="no-photo">Photo coming soon</span>`}</div>
          </div>
          <div class="info">
            <div class="crumbs"><a href="collection.html?c=${firstColl.key}">${firstColl.label}</a></div>
            <h1>${esc(p.name)}</h1>
            <div class="price">${money(p.price)}</div>
            <p class="ship-note"><u>Shipping</u> calculated at checkout. Free over $${esc(S().freeShipping)}.</p>

            <fieldset class="sizes">
              <legend class="field-label">Size</legend>
              ${sizes.map((s) => `<label><input type="radio" name="size" value="${esc(s)}"${s === defaultSize ? " checked" : ""}><span>${esc(s)}</span></label>`).join("")}
            </fieldset>

            <label class="field-label" for="qty">Quantity</label>
            <div class="qty">
              <button type="button" data-q="-1" aria-label="Decrease quantity">&minus;</button>
              <input id="qty" type="number" min="1" max="10" value="1" inputmode="numeric">
              <button type="button" data-q="1" aria-label="Increase quantity">+</button>
            </div>

            <div class="buy-stack">
              <button class="btn btn-outline btn-block" id="add">Add to cart</button>
              <button class="btn btn-shop btn-block" id="buy">Buy with <b>shop</b></button>
              <button class="more-pay" id="more-pay">More payment options</button>
            </div>

            <div class="desc">
              ${lines(p.blurb).map((l) => `<p>${esc(l)}</p>`).join("")}
              ${p.fabric ? `<p>Fabric: ${esc(p.fabric)}</p>` : ""}
              ${(p.details || []).length ? `<p>Details:</p><ul>${p.details.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
            </div>
          </div>`;

        const stage = $(".stage");
        let current = 0;
        $$(".thumbs button").forEach((b) =>
          b.addEventListener("click", () => {
            const i = +b.dataset.i;
            if (i === current) return;
            current = i;
            $$(".thumbs button").forEach((t) => t.setAttribute("aria-current", t === b));
            const old = $("img", stage);
            const nu = document.createElement("img");
            nu.src = src(imgs[i]);
            nu.alt = p.name;
            nu.style.opacity = 0;
            stage.appendChild(nu);
            requestAnimationFrame(() => {
              old && old.classList.add("leaving");
              nu.style.opacity = "";
              setTimeout(() => old && old.remove(), 550);
            });
          })
        );
        stage.addEventListener("click", () => stage.classList.toggle("zoom"));
        stage.addEventListener("mousemove", (e) => {
          if (!stage.classList.contains("zoom")) return;
          const r = stage.getBoundingClientRect();
          $$("img", stage).forEach((im) => (im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`));
        });
        stage.addEventListener("mouseleave", () => stage.classList.remove("zoom"));

        const qty = $("#qty");
        $$("[data-q]").forEach((b) => b.addEventListener("click", () => { qty.value = Math.max(1, Math.min(10, (+qty.value || 1) + +b.dataset.q)); }));
        const size = () => $('input[name="size"]:checked').value;

        $("#add").addEventListener("click", () => {
          addToCart(p.slug, size(), Math.max(1, +qty.value || 1));
          window.openCart();
        });
        $("#buy").addEventListener("click", () => {
          if (p.buy) location.href = p.buy;
          else toast("Checkout isn't connected yet. This is a preview of the shop.");
        });
        $("#more-pay").addEventListener("click", () => toast("Card, Apple Pay and PayPal appear here once checkout is connected."));

        const related = P().filter((x) => x !== p && (x.tags || []).some((t) => (p.tags || []).includes(t) && t !== "new" && t !== "best")).slice(0, 4);
        grid($("#related-grid"), related.length ? related : P().filter((x) => x !== p).slice(0, 4));
      },
    },
  };

  /* ---------------- Public API for the editor ---------------- */

  let saveTimer;
  window.GNARLY = {
    get state() { return state; },
    defaults: () => merge(published),
    FONTS,
    loadFont,
    src,
    page,
    toast,
    refresh(opts = {}) {
      applyTheme();
      applyText(opts.skip);
      applyImages();
      if (!opts.textOnly) {
        pages[page] && pages[page].draw();
        renderCart();
      }
    },
    save() {
      clearTimeout(saveTimer);
      return new Promise((res) => {
        saveTimer = setTimeout(() => store.set("design", { ...clone(state), basedOn: pubVersion() }).then(() => res(true), () => res(false)), 350);
      });
    },
    async reset() {
      await store.del("design");
      state = merge(published);
      this.refresh();
    },
    load(obj) {
      state = merge(published, obj);
      this.refresh();
      return this.save();
    },
    hasLocal: () => store.get("design").then((d) => !!d),
    previewIntro: () => intro(() => {}, true),
    // after Publish: the new live design, the photos to show until Pages catches up
    async published(obj, cacheMap) {
      published = obj;
      state = merge(published);
      imgCache = { ...imgCache, ...cacheMap };
      await store.set("imgcache", { version: obj.version, map: imgCache });
      await store.set("design", { ...clone(state), basedOn: obj.version });
      this.refresh();
    },
  };

  /* ---------------- Boot ---------------- */

  (async () => {
    published = await fetch("design.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const local = await store.get("design");
    const stale = local && pubVersion() && (!local.basedOn || local.basedOn < pubVersion());
    const cache = await store.get("imgcache");
    if (cache && cache.version && cache.version > pubVersion()) imgCache = cache.map || {};
    else if (cache) store.del("imgcache");
    state = merge(published, stale ? null : local);
    applyTheme();
    shell();
    applyText();
    applyImages();
    renderCart();
    if (pages[page]) {
      pages[page].init && pages[page].init();
      pages[page].draw();
    }
    document.dispatchEvent(new CustomEvent("gnarly:ready"));
    if (stale) staleNotice(local);
  })();

  function staleNotice(local) {
    const bar = document.createElement("div");
    bar.className = "stale";
    bar.setAttribute("role", "status");
    bar.innerHTML = `<p><b>The shop was updated.</b> You're seeing the new version. Changes you made on this device before the update are still saved.</p>
      <div><button type="button" data-keep>Bring back my changes</button><button type="button" data-new>Use the new version</button></div>`;
    document.body.appendChild(bar);
    requestAnimationFrame(() => bar.classList.add("on"));
    const done = () => { bar.classList.remove("on"); setTimeout(() => bar.remove(), 400); };
    $("[data-new]", bar).addEventListener("click", async () => { await store.del("design"); done(); });
    $("[data-keep]", bar).addEventListener("click", async () => {
      const { basedOn, ...rest } = local;
      state = merge(published, rest);
      window.GNARLY.refresh();
      await store.set("design", { ...clone(state), basedOn: pubVersion() });
      done();
      toast("Your changes are back. Download and send them to get them on the live site.");
    });
  }
})();
