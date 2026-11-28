(() => {
  "use strict";
  document.documentElement.classList.add("js");

  const P = window.PRODUCTS;
  const S = window.SHOP;
  const C = window.COLLECTIONS;
  const page = document.body.dataset.page;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + n.toFixed(2) + " USD";
  const img = (id) => "img/" + id + ".jpg";
  const bySlug = (s) => P.find((p) => p.slug === s);
  const inTag = (t) => (t === "all" ? P.slice() : P.filter((p) => p.tags.includes(t)));
  const collLabel = (k) => (C.find((c) => c.key === k) || C[0]).label;

  const icon = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 7h14l-1 13H6L5 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>',
    chev: '<svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="m1 1 4 4 4-4"/></svg>',
  };

  /* ---------------- Shell ---------------- */

  function shell() {
    const here = new URLSearchParams(location.search).get("c");
    const cur = (k) => (page === "collection" && here === k ? ' aria-current="page"' : "");

    document.body.insertAdjacentHTML(
      "afterbegin",
      `<a class="visually-hidden" href="#main">Skip to content</a>
      <div class="announce">Free shipping on orders over $${S.freeShipping}</div>
      <header class="site-header">
        <div class="wrap header-row">
          <button class="icon-btn menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="nav">${icon.menu}</button>
          <a class="wordmark" href="index.html">${esc(S.name)}</a>
          <nav class="nav" id="nav" aria-label="Main">
            <button class="icon-btn nav-close" aria-label="Close menu">${icon.close}</button>
            <div class="nav-drop">
              <button aria-expanded="false" aria-controls="drop">Collections ${icon.chev}</button>
              <div class="drop-panel" id="drop">
                ${C.map((c) => `<a href="collection.html?c=${c.key}">${c.label}</a>`).join("")}
              </div>
            </div>
            <a href="collection.html?c=new"${cur("new")}>New arrivals</a>
            <a href="collection.html?c=dresses"${cur("dresses")}>Dresses</a>
            <a href="collection.html?c=tops"${cur("tops")}>Tops</a>
            <a href="collection.html?c=sets"${cur("sets")}>Sets</a>
            <a href="collection.html?c=stage"${cur("stage")}>Stage fits</a>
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
              <p class="foot-mark">${esc(S.name)}</p>
              <p>Picked and shipped by ${esc(S.owner)}. ${esc(S.tagline)}</p>
            </div>
            <div>
              <h3>Shop</h3>
              ${C.slice(0, 5).map((c) => `<a href="collection.html?c=${c.key}">${c.label}</a>`).join("")}
            </div>
            <div>
              <h3>Help</h3>
              <a href="#" data-note="Shipping is free over $${S.freeShipping}. Orders go out in 2 to 4 days.">Shipping</a>
              <a href="#" data-note="Returns are accepted within 14 days, unworn with tags.">Returns</a>
              <a href="#" data-note="Message ${esc(S.owner)} on Instagram for sizing help.">Sizing</a>
            </div>
          </div>
          <div class="foot-legal">
            <span>&copy; 2026 ${esc(S.name)}</span>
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
            <input id="q" type="search" placeholder="${esc(S.searchHint)}" autocomplete="off">
            <button class="icon-btn" data-close aria-label="Close search">${icon.close}</button>
          </div>
          <div class="search-results"></div>
        </div>
      </div>
      <div class="toast" role="status"></div>`
    );

    // dropdown
    const drop = $(".nav-drop");
    const dropBtn = $("button", drop);
    dropBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = drop.classList.toggle("open");
      dropBtn.setAttribute("aria-expanded", open);
    });
    document.addEventListener("click", () => {
      drop.classList.remove("open");
      dropBtn.setAttribute("aria-expanded", "false");
    });

    // mobile nav
    const nav = $("#nav");
    const menuBtn = $(".menu-btn");
    menuBtn.addEventListener("click", () => openLayer("nav"));
    $(".nav-close").addEventListener("click", closeLayers);

    $$("[data-open]").forEach((b) => b.addEventListener("click", () => openLayer(b.dataset.open)));
    $$("[data-close]").forEach((b) => b.addEventListener("click", closeLayers));
    $(".scrim").addEventListener("click", closeLayers);
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeLayers());

    $$("[data-note]").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        toast(a.dataset.note);
      })
    );

    $("[data-checkout]").addEventListener("click", checkout);

    // search
    const q = $("#q");
    q.addEventListener("input", () => renderSearch(q.value));
    renderSearch("");

    function openLayer(which) {
      closeLayers();
      $(".scrim").classList.add("on");
      document.body.classList.add("locked");
      if (which === "cart") {
        $(".drawer").classList.add("on");
        $(".drawer").setAttribute("aria-hidden", "false");
        setTimeout(() => $(".drawer [data-close]").focus(), 50);
      } else if (which === "search") {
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
      ? P.filter((p) => (p.name + " " + p.blurb + " " + p.fabric + " " + p.tags.join(" ")).toLowerCase().includes(t))
      : P.filter((p) => p.tags.includes("new")).slice(0, 6);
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
  cart = cart.filter((l) => bySlug(l.slug));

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
    const count = cart.reduce((n, l) => n + l.qty, 0);
    const sub = cart.reduce((n, l) => n + bySlug(l.slug).price * l.qty, 0);
    const cc = $(".cart-count");
    cc.textContent = count || "";
    cc.classList.toggle("on", count > 0);

    const left = S.freeShipping - sub;
    $(".ship-text").textContent =
      left > 0 ? `You're $${left.toFixed(0)} away from free shipping.` : "Your order ships free.";
    $(".ship-track i").style.transform = `scaleX(${Math.min(1, sub / S.freeShipping)})`;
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
          <a href="product.html?p=${p.slug}"><img src="${img(p.images[0])}" alt="${esc(p.name)}"></a>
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
    if (S.cartCheckout) return (location.href = S.cartCheckout);
    if (cart.length === 1 && bySlug(cart[0].slug).buy) return (location.href = bySlug(cart[0].slug).buy);
    toast("Checkout isn't connected yet. This is a preview of the shop.");
  }

  /* ---------------- Cards + reveal ---------------- */

  function card(p, { quick = true } = {}) {
    const alt = p.images[1];
    const tag = p.tags.includes("new") ? '<span class="card-tag">New</span>' : "";
    return `<article class="card-wrap">
      <a class="card" href="product.html?p=${p.slug}">
        <div class="card-media${alt ? " has-alt" : ""}">
          ${tag}
          <img class="main" src="${img(p.images[0])}" alt="${esc(p.name)}" loading="lazy">
          ${alt ? `<img class="alt" src="${img(alt)}" alt="" loading="lazy">` : ""}
          ${quick ? `<button class="card-quick" data-quick="${p.slug}" tabindex="-1">Quick add, size ${p.sizes[Math.min(1, p.sizes.length - 1)]}</button>` : ""}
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
        const p = bySlug(b.dataset.quick);
        const size = p.sizes[Math.min(1, p.sizes.length - 1)];
        addToCart(p.slug, size);
        toast(`Added ${p.name}, size ${size}.`);
      })
    );
  }

  let io;
  function reveal(root) {
    const items = $$(".card-wrap", root);
    if (reduced || !("IntersectionObserver" in window)) return;
    items.forEach((el) => el.classList.add("reveal"));
    io =
      io ||
      new IntersectionObserver(
        (entries) => {
          // stagger the ones that enter together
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
    el.innerHTML = list.map((p) => card(p)).join("");
    bindQuick(el);
    reveal(el);
  }

  /* ---------------- Loader + hero ---------------- */

  function splitWords(text) {
    let i = 0;
    return text
      .split(" ")
      .map((w) => `<span class="word">${[...w].map((ch) => `<span class="ch" style="--i:${i++}">${esc(ch)}</span>`).join("")}</span>`)
      .join(" ");
  }

  function intro(done) {
    const seen = sessionStorage.getItem("gnarly-seen");
    if (reduced || seen) return done();
    sessionStorage.setItem("gnarly-seen", "1");
    const l = document.createElement("div");
    l.className = "loader";
    l.setAttribute("aria-hidden", "true");
    l.innerHTML = `<div class="loader-mark">${splitWords(S.name)}</div><div class="loader-line"><i></i></div>`;
    document.body.appendChild(l);
    document.body.classList.add("locked");

    const imgs = $$(".hero-media img");
    const ready = Promise.all(imgs.map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; }))));
    const minTime = new Promise((r) => setTimeout(r, 1500));
    Promise.race([Promise.all([ready, minTime]), new Promise((r) => setTimeout(r, 4000))]).then(() => {
      l.classList.add("out");
      document.body.classList.remove("locked");
      setTimeout(done, 350);
      setTimeout(() => l.remove(), 1200);
    });
  }

  /* ---------------- Pages ---------------- */

  function home() {
    $(".hero-title").innerHTML = splitWords(S.name);
    intro(() => requestAnimationFrame(() => $(".hero").classList.add("go")));
    grid($("#new-grid"), inTag("new").slice(0, 4));
    grid($("#best-grid"), inTag("best").slice(0, 4));
    grid($("#stage-grid"), inTag("stage").slice(0, 4));
  }

  function collection() {
    $("main").classList.add("fade");
    const params = new URLSearchParams(location.search);
    let key = params.get("c") || "all";
    if (!C.some((c) => c.key === key)) key = "all";
    let sort = "featured";

    const chips = $(".chips");
    chips.innerHTML = C.map((c) => `<button class="chip" data-k="${c.key}" aria-pressed="${c.key === key}">${c.label}</button>`).join("");

    function draw() {
      document.title = `${collLabel(key)} | ${S.name}`;
      $("#coll-title").textContent = collLabel(key);
      $$(".chip", chips).forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === key));
      let list = inTag(key);
      if (sort === "low") list.sort((a, b) => a.price - b.price);
      if (sort === "high") list.sort((a, b) => b.price - a.price);
      if (sort === "az") list.sort((a, b) => a.name.localeCompare(b.name));
      $(".count").textContent = `${list.length} ${list.length === 1 ? "piece" : "pieces"}`;
      grid($("#coll-grid"), list);
    }

    chips.addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b) return;
      key = b.dataset.k;
      history.replaceState(null, "", `?c=${key}`);
      draw();
    });
    $("#sort").addEventListener("change", (e) => { sort = e.target.value; draw(); });
    draw();
  }

  function product() {
    document.body.classList.add("page-bone");
    $("main").classList.add("fade");
    const p = bySlug(new URLSearchParams(location.search).get("p")) || P[0];
    document.title = `${p.name} | ${S.name}`;
    const firstColl = C.find((c) => c.key !== "all" && c.key !== "new" && c.key !== "best" && p.tags.includes(c.key)) || C[0];
    const defaultSize = p.sizes[Math.min(1, p.sizes.length - 1)];
    const many = p.images.length > 1;

    $("#pdp").innerHTML = `
      <div class="gallery${many ? "" : " single"}">
        ${many ? `<div class="thumbs">${p.images.map((id, i) => `<button data-i="${i}" aria-current="${i === 0}" aria-label="Show photo ${i + 1}"><img src="${img(id)}" alt=""></button>`).join("")}</div>` : ""}
        <div class="stage"><img src="${img(p.images[0])}" alt="${esc(p.name)}"></div>
      </div>
      <div class="info">
        <div class="crumbs"><a href="collection.html?c=${firstColl.key}">${firstColl.label}</a></div>
        <h1>${esc(p.name)}</h1>
        <div class="price">${money(p.price)}</div>
        <p class="ship-note"><u>Shipping</u> calculated at checkout. Free over $${S.freeShipping}.</p>

        <fieldset class="sizes">
          <legend class="field-label">Size</legend>
          ${p.sizes.map((s) => `<label><input type="radio" name="size" value="${s}"${s === defaultSize ? " checked" : ""}><span>${s}</span></label>`).join("")}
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
          <p>${esc(p.blurb)}</p>
          <p>Fabric: ${esc(p.fabric)}</p>
          <p>Details:</p>
          <ul>${p.details.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
        </div>
      </div>`;

    // gallery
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
        nu.src = img(p.images[i]);
        nu.alt = p.name;
        nu.style.opacity = 0;
        stage.appendChild(nu);
        requestAnimationFrame(() => {
          old.classList.add("leaving");
          nu.style.opacity = "";
          setTimeout(() => old.remove(), 550);
        });
      })
    );
    // hover zoom that follows the pointer
    stage.addEventListener("click", () => stage.classList.toggle("zoom"));
    stage.addEventListener("mousemove", (e) => {
      if (!stage.classList.contains("zoom")) return;
      const r = stage.getBoundingClientRect();
      $$("img", stage).forEach((im) => (im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`));
    });
    stage.addEventListener("mouseleave", () => stage.classList.remove("zoom"));

    // qty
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

    // related
    const related = P.filter((x) => x !== p && x.tags.some((t) => p.tags.includes(t) && t !== "new" && t !== "best")).slice(0, 4);
    grid($("#related-grid"), related.length ? related : P.filter((x) => x !== p).slice(0, 4));
  }

  /* ---------------- Boot ---------------- */

  shell();
  renderCart();
  if (page === "home") home();
  if (page === "collection") collection();
  if (page === "product") product();
})();
