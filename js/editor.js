// "Edit shop": a panel for changing the look, words, photos and products.
// Edits save in this browser only. "Download my design" makes a file that
// can be published to the live site (see tools/apply-design.py).
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "One size"];
  const COLLS = window.COLLECTIONS.filter((c) => c.key !== "all");

  const PRESETS = [
    { name: "Blush", page: "#f5e6ea", header: "#fbf7f7", text: "#000000", accent: "#c2255c" },
    { name: "Cherry", page: "#fde2e4", header: "#fff7f7", text: "#3a0710", accent: "#e0243b" },
    { name: "Lilac", page: "#ece6f5", header: "#f8f6fb", text: "#1a1030", accent: "#7b4bd6" },
    { name: "Baby blue", page: "#e3edf8", header: "#f6f9fd", text: "#0b1a2e", accent: "#2f6fd6" },
    { name: "Mint", page: "#e3f2ea", header: "#f6fbf8", text: "#0d2018", accent: "#1f9d6b" },
    { name: "Butter", page: "#f7f0d8", header: "#fdfbf2", text: "#1f1a0a", accent: "#c27a00" },
    { name: "Clean white", page: "#ffffff", header: "#ffffff", text: "#111111", accent: "#111111" },
  ];

  const WORDS = [
    ["Top banner", "announce"],
    ["Big photo caption", "heroLine"],
    ["Big photo button", "heroButton"],
    ["New arrivals title", "newTitle"],
    ["New arrivals “View all” button", "viewAll"],
    ["Shop all title", "shopTitle"],
    ["“See everything” button", "seeAll"],
    ["Look book title", "stageTitle"],
    ["Look book caption", "lookbookLine"],
    ["Footer line", "footerLine", true],
  ];

  const PHOTOS = [
    ["Big photo, left", "hero1"],
    ["Big photo, middle", "hero2"],
    ["Big photo, right", "hero3"],
  ];

  let G, panel, tab = "look", openSlug = null, publishing = false;
  const S = () => G.state;

  /* ---------- helpers ---------- */

  function changed(opts) {
    G.refresh(opts);
    G.save().then((ok) => { setStatus(ok ? "Saved on this device" : "Couldn't save. Your browser may be in private mode."); drawChanges(); });
    setStatus("Saving…");
  }

  function setStatus(t) {
    const el = $(".ed-status", panel);
    if (el) el.textContent = t;
  }

  // shrink a photo so it saves quickly and the design file stays small
  function readPhoto(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        const max = 1400;
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", 0.84));
      };
      im.onerror = () => rej(new Error("That file isn't a photo we can read."));
      im.src = url;
    });
  }

  function pickPhotos(multiple) {
    return new Promise((res) => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = "image/*";
      inp.multiple = !!multiple;
      inp.onchange = async () => {
        const out = [];
        for (const f of inp.files) {
          try { out.push(await readPhoto(f)); } catch (e) { G.toast(e.message); }
        }
        res(out);
      };
      inp.click();
    });
  }

  const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  function uniqueSlug(name, except) {
    let base = slugify(name), s = base, n = 2;
    while (S().products.some((p) => p.slug === s && p !== except)) s = base + "-" + n++;
    return s;
  }

  /* ---------- panel ---------- */

  function build() {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<button class="ed-fab" type="button" aria-label="Edit shop">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>
        <span>Edit shop</span>
      </button>
      <aside class="ed" aria-label="Edit shop" hidden>
        <header class="ed-head">
          <div>
            <h2>Edit shop</h2>
            <p>Tap any words on the page to type over them.</p>
          </div>
          <button class="ed-done" type="button">Done</button>
        </header>
        <nav class="ed-tabs" role="tablist">
          <button role="tab" data-tab="look">Look</button>
          <button role="tab" data-tab="words">Words</button>
          <button role="tab" data-tab="photos">Photos</button>
          <button role="tab" data-tab="products">Products</button>
          <button role="tab" data-tab="opening">Opening</button>
        </nav>
        <div class="ed-body"></div>
        <footer class="ed-foot">
          <div class="ed-pub">
            <button type="button" class="ed-btn ed-primary ed-big" data-act="publish">Publish to the live site</button>
            <div class="ed-unlock" hidden>
              <label class="ed-field"><span>Publish password</span>
                <input class="ed-input" type="password" autocomplete="current-password" data-pw placeholder="The password ${esc(S().shop.helper || "Trylen")} gave you">
              </label>
              <div class="ed-row2">
                <button type="button" class="ed-btn ed-primary" data-act="unlock">Unlock and publish</button>
                <button type="button" class="ed-btn" data-act="cancel-unlock">Cancel</button>
              </div>
            </div>
            <p class="ed-pubmsg" role="status"></p>
            <span class="ed-status">Changes save on this device until you publish</span>
          </div>
          <details class="ed-more">
            <summary>See what changed</summary>
            <div>
              <div class="ed-changes"></div>
              <button type="button" class="ed-btn" data-act="download">Download my design</button>
              <button type="button" class="ed-btn" data-act="open">Open a design file</button>
              <button type="button" class="ed-btn ed-danger" data-act="reset">Undo all my changes</button>
            </div>
          </details>
        </footer>
      </aside>`
    );
    panel = $(".ed");
    $(".ed-fab").addEventListener("click", open);
    $(".ed-done", panel).addEventListener("click", close);
    $$(".ed-tabs button", panel).forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; draw(); }));
    $('[data-act="download"]', panel).addEventListener("click", download);
    $('[data-act="publish"]', panel).addEventListener("click", () => publish());
    $('[data-act="unlock"]', panel).addEventListener("click", () => publish($("[data-pw]", panel).value));
    $("[data-pw]", panel).addEventListener("keydown", (e) => { if (e.key === "Enter") publish(e.target.value); });
    $('[data-act="cancel-unlock"]', panel).addEventListener("click", () => { $(".ed-unlock", panel).hidden = true; drawChanges(); });
    $(".ed-more", panel).addEventListener("toggle", drawChanges);
    $('[data-act="open"]', panel).addEventListener("click", importFile);
    $('[data-act="reset"]', panel).addEventListener("click", async () => {
      if (!confirm("Undo every change you've made? This can't be taken back.")) return;
      await G.reset();
      openSlug = null;
      draw();
      setStatus("Back to the original");
    });

    // in edit mode, tapping a product card opens it in the panel
    document.addEventListener(
      "click",
      (e) => {
        if (!document.body.classList.contains("editing")) return;
        if (e.target.closest(".ed")) return;
        const c = e.target.closest(".card");
        if (c) {
          e.preventDefault();
          e.stopPropagation();
          tab = "products";
          openSlug = c.dataset.slug;
          draw();
          const row = $(`.ed-prod[data-slug="${CSS.escape(openSlug)}"]`, panel);
          row && row.scrollIntoView({ block: "start", behavior: "smooth" });
          return;
        }
        const ph = e.target.closest("[data-img]");
        if (ph) {
          e.preventDefault();
          replacePhoto(ph.dataset.img);
          return;
        }
        // keep links from leaving the page while typing on them
        const a = e.target.closest("a[data-k]");
        if (a) e.preventDefault();
      },
      true
    );

    if (sessionStorage.getItem("gnarly-editing")) open();
  }

  function open() {
    document.body.classList.add("editing");
    sessionStorage.setItem("gnarly-editing", "1");
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add("on"));
    $(".ed-fab").hidden = true;
    inline(true);
    G.refresh();
    draw();
    drawChanges();
  }

  function close() {
    document.body.classList.remove("editing");
    sessionStorage.removeItem("gnarly-editing");
    panel.classList.remove("on");
    setTimeout(() => (panel.hidden = true), 400);
    $(".ed-fab").hidden = false;
    inline(false);
    G.refresh();
  }

  // type straight onto the page
  function inline(on) {
    $$("[data-k]").forEach((el) => {
      if (on) {
        el.setAttribute("contenteditable", "plaintext-only");
        if (el.contentEditable !== "plaintext-only") el.setAttribute("contenteditable", "true");
        el.spellcheck = true;
        el.oninput = () => {
          S().text[el.dataset.k] = el.textContent.replace(/\s+/g, " ").trim();
          changed({ textOnly: true, skip: el });
          const f = $(`[data-word="${el.dataset.k}"]`, panel);
          if (f && document.activeElement !== f) f.value = S().text[el.dataset.k];
        };
        el.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); el.blur(); } };
      } else {
        el.removeAttribute("contenteditable");
        el.oninput = el.onkeydown = null;
      }
    });
  }

  function draw() {
    $$(".ed-tabs button", panel).forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab));
    const body = $(".ed-body", panel);
    body.innerHTML = { look: lookTab, words: wordsTab, photos: photosTab, products: productsTab, opening: openingTab }[tab]();
    ({ look: bindLook, words: bindWords, photos: bindPhotos, products: bindProducts, opening: bindOpening })[tab](body);
  }

  /* ---------- Look ---------- */

  function lookTab() {
    const t = S().theme;
    G.FONTS.heading.forEach(G.loadFont);
    G.FONTS.body.forEach(G.loadFont);
    return `
      <section class="ed-sec">
        <h3>Shop name</h3>
        <input class="ed-input" data-shop="name" value="${esc(S().shop.name)}">
      </section>
      <section class="ed-sec">
        <h3>Colors</h3>
        <div class="ed-presets">
          ${PRESETS.map((p, i) => `<button type="button" class="ed-preset${p.page === t.page && p.accent === t.accent ? " on" : ""}" data-preset="${i}">
            <span class="sw" style="background:${p.page}"><i style="background:${p.accent}"></i><b style="background:${p.text}"></b></span>${p.name}</button>`).join("")}
        </div>
        <div class="ed-colors">
          ${[["Background", "page"], ["Top bar", "header"], ["Text & buttons", "text"], ["Accent", "accent"]].map(([l, k]) => `
            <label class="ed-color"><input type="color" data-theme="${k}" value="${t[k]}"><span>${l}</span></label>`).join("")}
        </div>
      </section>
      <section class="ed-sec">
        <h3>Title font</h3>
        <div class="ed-fonts">
          ${G.FONTS.heading.map((f) => `<button type="button" class="ed-font${f === t.heading ? " on" : ""}" data-font="heading" data-name="${f}" style="font-family:'${f}'">${esc(S().shop.name)}<small>${f}</small></button>`).join("")}
        </div>
      </section>
      <section class="ed-sec">
        <h3>Everyday font</h3>
        <div class="ed-fonts ed-fonts-sm">
          ${G.FONTS.body.map((f) => `<button type="button" class="ed-font${f === t.body ? " on" : ""}" data-font="body" data-name="${f}" style="font-family:'${f}'">Add to cart<small>${f}</small></button>`).join("")}
        </div>
      </section>
      <section class="ed-sec">
        <h3>Big photos at the top</h3>
        <div class="ed-seg">
          ${[["Big", "big"], ["Short", "short"], ["Off", "off"]].map(([l, v]) => `<button type="button" data-hero="${v}" class="${(t.hero || "big") === v ? "on" : ""}">${l}</button>`).join("")}
        </div>
      </section>
      <section class="ed-sec">
        <h3>Corners</h3>
        <div class="ed-seg">
          ${[["Sharp", 0], ["Soft", 10], ["Round", 22]].map(([l, v]) => `<button type="button" data-radius="${v}" class="${+t.radius === v ? "on" : ""}">${l}</button>`).join("")}
        </div>
      </section>
      <section class="ed-sec">
        <h3>Product photo shape</h3>
        <div class="ed-seg">
          ${[["Tall", "4 / 5"], ["Taller", "3 / 4"], ["Square", "1 / 1"]].map(([l, v]) => `<button type="button" data-ratio="${v}" class="${t.ratio === v ? "on" : ""}">${l}</button>`).join("")}
        </div>
      </section>
      <section class="ed-sec">
        <h3>Free shipping over</h3>
        <label class="ed-money">$<input class="ed-input" type="number" min="0" step="1" data-shop="freeShipping" value="${esc(S().shop.freeShipping)}"></label>
      </section>`;
  }

  function bindLook(body) {
    const t = S().theme;
    $$("[data-preset]", body).forEach((b) =>
      b.addEventListener("click", () => {
        const p = PRESETS[b.dataset.preset];
        Object.assign(t, { page: p.page, header: p.header, text: p.text, accent: p.accent });
        changed();
        draw();
      })
    );
    $$("[data-theme]", body).forEach((inp) =>
      inp.addEventListener("input", () => {
        t[inp.dataset.theme] = inp.value;
        $$(".ed-preset", body).forEach((x) => x.classList.remove("on"));
        changed({ textOnly: true });
      })
    );
    $$("[data-font]", body).forEach((b) =>
      b.addEventListener("click", () => {
        t[b.dataset.font] = b.dataset.name;
        $$(`[data-font="${b.dataset.font}"]`, body).forEach((x) => x.classList.toggle("on", x === b));
        changed({ textOnly: true });
      })
    );
    $$("[data-radius]", body).forEach((b) =>
      b.addEventListener("click", () => {
        t.radius = +b.dataset.radius;
        $$("[data-radius]", body).forEach((x) => x.classList.toggle("on", x === b));
        changed({ textOnly: true });
      })
    );
    $$("[data-hero]", body).forEach((b) =>
      b.addEventListener("click", () => {
        t.hero = b.dataset.hero;
        $$("[data-hero]", body).forEach((x) => x.classList.toggle("on", x === b));
        changed({ textOnly: true });
      })
    );
    $$("[data-ratio]", body).forEach((b) =>
      b.addEventListener("click", () => {
        t.ratio = b.dataset.ratio;
        $$("[data-ratio]", body).forEach((x) => x.classList.toggle("on", x === b));
        changed({ textOnly: true });
      })
    );
    $$("[data-shop]", body).forEach((inp) =>
      inp.addEventListener("input", () => {
        const k = inp.dataset.shop;
        S().shop[k] = k === "freeShipping" ? Math.max(0, +inp.value || 0) : inp.value;
        if (k === "freeShipping") S().text.announce = `Free shipping on orders over $${S().shop.freeShipping}`;
        changed({ textOnly: k === "name" });
      })
    );
  }

  /* ---------- Words ---------- */

  function wordsTab() {
    const home = G.page === "home";
    return `
      <p class="ed-tip">${home ? "You can also tap the words on the page and type." : "Most of these are on the home page."}</p>
      ${WORDS.map(([label, k, long]) => `
        <label class="ed-field"><span>${label}</span>
          ${long
            ? `<textarea class="ed-input" rows="3" data-word="${k}">${esc(S().text[k])}</textarea>`
            : `<input class="ed-input" data-word="${k}" value="${esc(S().text[k])}">`}
        </label>`).join("")}`;
  }

  function bindWords(body) {
    $$("[data-word]", body).forEach((inp) =>
      inp.addEventListener("input", () => {
        S().text[inp.dataset.word] = inp.value;
        changed({ textOnly: true });
      })
    );
  }

  /* ---------- Photos ---------- */

  function photosTab() {
    const lb = S().images.lookbook || [];
    return `
      <section class="ed-sec">
        <h3>Look book</h3>
        <p class="ed-tip">Photos for the look book at the bottom of the home page. Add as many as you like. Tap ← to move one earlier.</p>
        <div class="ed-thumbs">
          ${lb.map((im, j) => `
            <div class="ed-thumb">
              <img src="${esc(G.src(im))}" alt="">
              ${j > 0 ? `<button type="button" data-lbup="${j}" title="Move earlier">←</button>` : ""}
              <button type="button" class="x" data-lbrm="${j}" aria-label="Remove photo">×</button>
            </div>`).join("")}
          <button type="button" class="ed-thumb ed-addimg" data-lbadd>+<span>Add photos</span></button>
        </div>
      </section>
      <section class="ed-sec">
      <h3>Big photos at the top</h3>
      <p class="ed-tip">${G.page === "home" ? "You can also tap a photo on the page to change it. Turn these on or off in Look." : "These photos are on the home page."}</p>
      <div class="ed-photo-grid">
        ${PHOTOS.map(([label, k]) => `
          <button type="button" class="ed-photo" data-photo="${k}">
            <img src="${esc(G.src(S().images[k]))}" alt="">
            <span>${label}</span><em>Change</em>
          </button>`).join("")}
      </div>
      </section>`;
  }

  async function replacePhoto(k) {
    const [d] = await pickPhotos(false);
    if (!d) return;
    S().images[k] = d;
    changed({ textOnly: true });
    if (tab === "photos") draw();
  }

  function bindPhotos(body) {
    $$("[data-photo]", body).forEach((b) => b.addEventListener("click", () => replacePhoto(b.dataset.photo)));
    const lb = () => (S().images.lookbook = S().images.lookbook || []);
    $("[data-lbadd]", body).addEventListener("click", async () => {
      const add = await pickPhotos(true);
      if (!add.length) return;
      lb().push(...add);
      changed();
      draw();
    });
    $$("[data-lbrm]", body).forEach((b) => b.addEventListener("click", () => { lb().splice(+b.dataset.lbrm, 1); changed(); draw(); }));
    $$("[data-lbup]", body).forEach((b) => b.addEventListener("click", () => {
      const j = +b.dataset.lbup, a = lb();
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
      changed();
      draw();
    }));
  }


  /* ---------- Opening (the loading screen) ---------- */

  const INTRO_COLORS = [
    { name: "Rose", bg: "#f0d3de", big: "#d49ab1", small: "#fef8fa" },
    { name: "Soft blush", bg: "#f4e3e9", big: "#e0b6c6", small: "#ffffff" },
    { name: "Bubblegum", bg: "#f7c6d9", big: "#e0679a", small: "#ffffff" },
    { name: "Black & pink", bg: "#141012", big: "#f2b8cc", small: "#ffffff" },
    { name: "Cream", bg: "#f6efe6", big: "#c9a27e", small: "#8a6a4f" },
    { name: "White & black", bg: "#ffffff", big: "#111111", small: "#777777" },
  ];
  const INTRO_FONTS = ["Playfair Display", "Bodoni Moda", "DM Serif Display", "Cormorant Garamond", "Gloock", "Geist Serif", "Fraunces", "Syne", "Unbounded"];

  function introVals() {
    const t = S().theme, x = S().text;
    return {
      bg: t.loaderBg || t.page,
      big: t.loaderText || t.text,
      small: t.loaderSub || t.text,
      font: t.loaderFont || t.heading,
      weight: +t.loaderWeight || 400,
      title: String(x.loaderTitle || "").trim() || S().shop.name,
      line: String(x.loaderLine || "").trim(),
    };
  }

  function openingTab() {
    const t = S().theme, v = introVals();
    INTRO_FONTS.forEach(G.loadFont);
    const seg = (key, opts, cur) => `<div class="ed-seg">${opts.map(([l, val]) => `<button type="button" data-${key}="${val}" class="${String(cur) === String(val) ? "on" : ""}">${l}</button>`).join("")}</div>`;
    return `
      <p class="ed-tip">This is the screen people see for a few seconds when they first open the shop.</p>
      <div class="ed-intro-pin">
        <div class="ed-intro-prev" aria-hidden="true">
          <div class="ed-intro-big"></div>
          <div class="ed-intro-small"></div>
        </div>
        <button type="button" class="ed-intro-play" data-act="play">▶ Play it</button>
      </div>

      <section class="ed-sec">
        <label class="ed-field"><span>Big words</span>
          <input class="ed-input" data-intro="loaderTitle" value="${esc(S().text.loaderTitle || "")}" placeholder="${esc(S().shop.name)}">
        </label>
        <label class="ed-field"><span>Small words underneath <small>(leave empty to hide)</small></span>
          <input class="ed-input" data-intro="loaderLine" value="${esc(S().text.loaderLine || "")}" placeholder="like your Instagram name">
        </label>
      </section>

      <section class="ed-sec">
        <h3>Colors</h3>
        <div class="ed-presets">
          ${INTRO_COLORS.map((c, i) => `<button type="button" class="ed-preset${c.bg === v.bg && c.big === v.big ? " on" : ""}" data-icolor="${i}">
            <span class="sw" style="background:${c.bg}"><i style="background:${c.big}"></i><b style="background:${c.small}"></b></span>${c.name}</button>`).join("")}
        </div>
        <div class="ed-colors ed-colors-3">
          ${[["Background", "loaderBg", v.bg], ["Big words", "loaderText", v.big], ["Small words", "loaderSub", v.small]].map(([l, k, val]) => `
            <label class="ed-color"><input type="color" data-icol="${k}" value="${val}"><span>${l}</span></label>`).join("")}
        </div>
      </section>

      <section class="ed-sec">
        <h3>Font</h3>
        <div class="ed-fonts">
          ${INTRO_FONTS.map((f) => `<button type="button" class="ed-font${f === v.font ? " on" : ""}" data-ifont="${f}" style="font-family:'${f}'">${esc(v.title.split(" ").slice(0, 2).join(" "))}<small>${f}</small></button>`).join("")}
        </div>
      </section>

      <section class="ed-sec">
        <h3>Thickness</h3>
        ${seg("iweight", [["Thin", 400], ["Medium", 500], ["Bold", 700]], v.weight)}
      </section>

      <section class="ed-sec">
        <h3>Speed</h3>
        ${seg("ispeed", [["Slow", 1.4], ["Normal", 1], ["Quick", 0.6]], +t.loaderSpeed || 1)}
      </section>

      <section class="ed-sec">
        <h3>When it shows</h3>
        ${seg("ievery", [["Once per visit", "no"], ["Every time", "yes"]], t.loaderEvery ? "yes" : "no")}
        <p class="ed-tip">"Once per visit" shows it when someone opens the shop, but not again while they click around. "Every time" shows it whenever the home page opens.</p>
      </section>`;
  }

  function drawIntroPreview(body) {
    const v = introVals(), box = $(".ed-intro-prev", body);
    if (!box) return;
    box.style.background = v.bg;
    const big = $(".ed-intro-big", box), small = $(".ed-intro-small", box);
    big.textContent = v.title;
    big.style.color = v.big;
    big.style.fontFamily = `"${v.font}", Georgia, serif`;
    big.style.fontWeight = v.weight;
    small.textContent = v.line;
    small.style.color = v.small;
    small.hidden = !v.line;
  }

  function bindOpening(body) {
    const t = S().theme;
    const after = () => { changed({ textOnly: true }); drawIntroPreview(body); };
    drawIntroPreview(body);
    $('[data-act="play"]', body).addEventListener("click", () => G.previewIntro());
    $$("[data-intro]", body).forEach((inp) =>
      inp.addEventListener("input", () => {
        S().text[inp.dataset.intro] = inp.value;
        after();
        $$("[data-ifont]", body).forEach((b) => (b.firstChild.textContent = introVals().title.split(" ").slice(0, 2).join(" ")));
      })
    );
    $$("[data-icolor]", body).forEach((b) =>
      b.addEventListener("click", () => {
        const c = INTRO_COLORS[b.dataset.icolor];
        Object.assign(t, { loaderBg: c.bg, loaderText: c.big, loaderSub: c.small });
        $$("[data-icolor]", body).forEach((x) => x.classList.toggle("on", x === b));
        $('[data-icol="loaderBg"]', body).value = c.bg;
        $('[data-icol="loaderText"]', body).value = c.big;
        $('[data-icol="loaderSub"]', body).value = c.small;
        after();
      })
    );
    $$("[data-icol]", body).forEach((inp) =>
      inp.addEventListener("input", () => {
        t[inp.dataset.icol] = inp.value;
        $$("[data-icolor]", body).forEach((x) => x.classList.remove("on"));
        after();
      })
    );
    $$("[data-ifont]", body).forEach((b) =>
      b.addEventListener("click", () => {
        t.loaderFont = b.dataset.ifont;
        $$("[data-ifont]", body).forEach((x) => x.classList.toggle("on", x === b));
        after();
      })
    );
    const segBind = (key, set) => $$(`[data-${key}]`, body).forEach((b) =>
      b.addEventListener("click", () => {
        set(b.dataset[key]);
        $$(`[data-${key}]`, body).forEach((x) => x.classList.toggle("on", x === b));
        after();
      }));
    segBind("iweight", (v) => (t.loaderWeight = +v));
    segBind("ispeed", (v) => (t.loaderSpeed = +v));
    segBind("ievery", (v) => (t.loaderEvery = v === "yes"));
  }

  /* ---------- Products ---------- */

  function productsTab() {
    const list = S().products;
    return `
      <button type="button" class="ed-btn ed-primary ed-add" data-act="add">+ Add a product</button>
      <p class="ed-tip">Tap a product to change it. ${G.page !== "product" ? "You can also tap one on the page." : ""}</p>
      <ul class="ed-prods">
        ${list.map((p, i) => `
          <li class="ed-prod${p.slug === openSlug ? " open" : ""}" data-slug="${esc(p.slug)}">
            <button type="button" class="ed-prod-row" data-toggle="${esc(p.slug)}">
              ${p.images && p.images[0] ? `<img src="${esc(G.src(p.images[0]))}" alt="">` : `<span class="ed-noimg">No photo</span>`}
              <span><b>${esc(p.name)}</b><small>$${esc(p.price)}</small></span>
              <svg width="12" height="8" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m1 1 4 4 4-4"/></svg>
            </button>
            ${p.slug === openSlug ? productForm(p, i, list.length) : ""}
          </li>`).join("")}
      </ul>`;
  }

  function productForm(p, i, n) {
    const imgs = p.images || [];
    const tags = p.tags || [];
    const sizes = p.sizes || [];
    return `
      <div class="ed-form">
        <label class="ed-field"><span>Name</span><input class="ed-input" data-p="name" value="${esc(p.name)}"></label>
        <label class="ed-field"><span>Price</span><span class="ed-money">$<input class="ed-input" type="number" min="0" step="1" data-p="price" value="${esc(p.price)}"></span></label>

        <div class="ed-field"><span>Photos <small>(first one shows in the shop, second shows when you hover)</small></span>
          <div class="ed-thumbs">
            ${imgs.map((im, j) => `
              <div class="ed-thumb">
                <img src="${esc(G.src(im))}" alt="">
                ${j === 0 ? `<em>Main</em>` : `<button type="button" data-main="${j}" title="Make this the main photo">Make main</button>`}
                <button type="button" class="x" data-rmimg="${j}" aria-label="Remove photo">×</button>
              </div>`).join("")}
            <button type="button" class="ed-thumb ed-addimg" data-addimg>+<span>Add photos</span></button>
          </div>
        </div>

        <div class="ed-field"><span>Sizes</span>
          <div class="ed-chips">${SIZES.map((s) => `<button type="button" data-size="${s}" class="${sizes.includes(s) ? "on" : ""}">${s}</button>`).join("")}</div>
        </div>

        <div class="ed-field"><span>Shows up in</span>
          <div class="ed-chips">${COLLS.map((c) => `<button type="button" data-tag="${c.key}" class="${tags.includes(c.key) ? "on" : ""}">${c.label}</button>`).join("")}</div>
        </div>

        <label class="ed-field"><span>Description</span><textarea class="ed-input" rows="4" data-p="blurb">${esc(p.blurb)}</textarea></label>
        <label class="ed-field"><span>Fabric</span><input class="ed-input" data-p="fabric" value="${esc(p.fabric)}"></label>
        <label class="ed-field"><span>Details <small>(one per line)</small></span><textarea class="ed-input" rows="3" data-details>${esc((p.details || []).join("\n"))}</textarea></label>
        <label class="ed-field"><span>Buy link <small>(optional, for later)</small></span><input class="ed-input" data-p="buy" placeholder="https://" value="${esc(p.buy)}"></label>

        <div class="ed-row">
          <button type="button" class="ed-btn" data-move="-1" ${i === 0 ? "disabled" : ""}>Move up</button>
          <button type="button" class="ed-btn" data-move="1" ${i === n - 1 ? "disabled" : ""}>Move down</button>
          <a class="ed-btn" href="product.html?p=${esc(p.slug)}" data-view>See its page</a>
        </div>
        <button type="button" class="ed-btn ed-danger" data-delete>Delete this product</button>
      </div>`;
  }

  function bindProducts(body) {
    $('[data-act="add"]', body).addEventListener("click", () => {
      const p = {
        slug: uniqueSlug("new product"),
        name: "New product",
        price: 40,
        images: [],
        tags: ["new"],
        sizes: ["S", "M", "L"],
        blurb: "",
        fabric: "",
        details: [],
        buy: "",
      };
      S().products.unshift(p);
      openSlug = p.slug;
      changed();
      draw();
      $('[data-p="name"]', panel)?.select();
    });

    $$("[data-toggle]", body).forEach((b) =>
      b.addEventListener("click", () => {
        openSlug = openSlug === b.dataset.toggle ? null : b.dataset.toggle;
        draw();
      })
    );

    const li = $(".ed-prod.open", body);
    if (!li) return;
    const p = S().products.find((x) => x.slug === openSlug);
    const idx = S().products.indexOf(p);
    const row = () => {
      const r = $(".ed-prod-row span", li);
      r.innerHTML = `<b>${esc(p.name)}</b><small>$${esc(p.price)}</small>`;
    };

    $$("[data-p]", li).forEach((inp) =>
      inp.addEventListener("input", () => {
        const k = inp.dataset.p;
        p[k] = k === "price" ? Math.max(0, +inp.value || 0) : inp.value;
        row();
        changed();
      })
    );
    $("[data-details]", li).addEventListener("input", (e) => {
      p.details = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
      changed();
    });
    $$("[data-size]", li).forEach((b) =>
      b.addEventListener("click", () => {
        const s = b.dataset.size;
        p.sizes = p.sizes || [];
        p.sizes = p.sizes.includes(s) ? p.sizes.filter((x) => x !== s) : SIZES.filter((x) => x === s || p.sizes.includes(x));
        b.classList.toggle("on");
        changed();
      })
    );
    $$("[data-tag]", li).forEach((b) =>
      b.addEventListener("click", () => {
        const t = b.dataset.tag;
        p.tags = p.tags || [];
        p.tags = p.tags.includes(t) ? p.tags.filter((x) => x !== t) : [...p.tags, t];
        b.classList.toggle("on");
        changed();
      })
    );
    $("[data-addimg]", li).addEventListener("click", async () => {
      const add = await pickPhotos(true);
      if (!add.length) return;
      p.images = [...(p.images || []), ...add];
      changed();
      draw();
    });
    $$("[data-rmimg]", li).forEach((b) =>
      b.addEventListener("click", () => {
        p.images.splice(+b.dataset.rmimg, 1);
        changed();
        draw();
      })
    );
    $$("[data-main]", li).forEach((b) =>
      b.addEventListener("click", () => {
        const [im] = p.images.splice(+b.dataset.main, 1);
        p.images.unshift(im);
        changed();
        draw();
      })
    );
    $$("[data-move]", li).forEach((b) =>
      b.addEventListener("click", () => {
        const to = idx + +b.dataset.move;
        const list = S().products;
        [list[idx], list[to]] = [list[to], list[idx]];
        changed();
        draw();
      })
    );
    $("[data-delete]", li).addEventListener("click", () => {
      if (!confirm(`Delete ${p.name}?`)) return;
      S().products.splice(idx, 1);
      openSlug = null;
      changed();
      draw();
      if (G.page === "product" && new URLSearchParams(location.search).get("p") === p.slug) location.href = "index.html";
    });
    // a renamed product keeps its link; the slug only changes for brand new ones
    $('[data-p="name"]', li).addEventListener("change", () => {
      if (!p.slug.startsWith("new-product")) return;
      const old = p.slug;
      p.slug = uniqueSlug(p.name, p);
      openSlug = p.slug;
      if (old !== p.slug) { changed(); draw(); }
    });
  }


  /* ---------- What changed (compared with the live site) ---------- */

  const THEME_LABELS = { page: "Background color", header: "Top bar color", text: "Text & button color", accent: "Accent color", radius: "Corners", ratio: "Product photo shape", hero: "Big photos at the top", loaderBg: "Loading screen background", loaderText: "Loading screen big words color", loaderSub: "Loading screen small words color", loaderFont: "Loading screen font", loaderWeight: "Loading screen thickness", loaderSpeed: "Loading screen speed", loaderEvery: "Loading screen shows every time", heading: "Title font", body: "Everyday font" };
  const SHOP_LABELS = { name: "Shop name", freeShipping: "Free shipping over" };
  const P_LABELS = { name: "name", price: "price", blurb: "description", fabric: "fabric", buy: "buy link" };
  const short = (v) => { v = String(v ?? ""); return v.length > 60 ? v.slice(0, 57) + "…" : v; };
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

  function changes() {
    const base = G.defaults(), cur = S(), out = [];
    for (const k in SHOP_LABELS) if (!same(base.shop[k], cur.shop[k])) out.push(`${SHOP_LABELS[k]}: "${short(base.shop[k])}" → "${short(cur.shop[k])}"`);
    for (const k in THEME_LABELS) if (!same(base.theme[k], cur.theme[k])) out.push(`${THEME_LABELS[k]}: ${base.theme[k]} → ${cur.theme[k]}`);
    for (const [label, k] of WORDS) if (!same(base.text[k], cur.text[k])) out.push(`${label}: "${short(base.text[k])}" → "${short(cur.text[k])}"`);
    for (const [label, k] of [["Loading screen big words", "loaderTitle"], ["Loading screen small words", "loaderLine"]]) if (!same(base.text[k], cur.text[k])) out.push(`${label}: "${short(base.text[k])}" → "${short(cur.text[k])}"`);
    if (!same(base.text.announce, cur.text.announce) && !WORDS.some(([, k]) => k === "announce")) out.push("Top banner changed");
    for (const [label, k] of PHOTOS) if (!same(base.images[k], cur.images[k])) out.push(`New photo: ${label}`);
    {
      const a = base.images.lookbook || [], b = cur.images.lookbook || [];
      const added = b.filter((x) => !a.includes(x)).length, gone = a.filter((x) => !b.includes(x)).length;
      if (added) out.push(`Look book: ${added} photo${added > 1 ? "s" : ""} added`);
      if (gone) out.push(`Look book: ${gone} photo${gone > 1 ? "s" : ""} removed`);
      if (!added && !gone && !same(a, b)) out.push("Look book: photo order changed");
    }

    const was = new Map(base.products.map((p) => [p.slug, p]));
    const now = new Map(cur.products.map((p) => [p.slug, p]));
    for (const p of cur.products) {
      const o = was.get(p.slug);
      if (!o) { out.push(`Added product: ${p.name} ($${p.price})`); continue; }
      const bits = [];
      for (const k in P_LABELS) if (!same(o[k], p[k])) bits.push(k === "price" ? `price $${o.price} → $${p.price}` : k === "name" ? `renamed from "${o.name}"` : `${P_LABELS[k]} changed`);
      if (!same(o.sizes, p.sizes)) bits.push(`sizes now ${(p.sizes || []).join(", ") || "none"}`);
      if (!same(o.tags, p.tags)) bits.push(`shows in ${(p.tags || []).join(", ") || "nothing"}`);
      if (!same(o.details, p.details)) bits.push("details changed");
      if (!same(o.images, p.images)) {
        const added = (p.images || []).filter((x) => !(o.images || []).includes(x)).length;
        const gone = (o.images || []).filter((x) => !(p.images || []).includes(x)).length;
        bits.push([added && `${added} photo${added > 1 ? "s" : ""} added`, gone && `${gone} removed`, !added && !gone && "photo order changed"].filter(Boolean).join(", "));
      }
      if (bits.length) out.push(`${p.name}: ${bits.join("; ")}`);
    }
    for (const o of base.products) if (!now.has(o.slug)) out.push(`Deleted product: ${o.name}`);
    const order = (list) => list.filter((p) => was.has(p.slug) && now.has(p.slug)).map((p) => p.slug).join();
    if (order(base.products) !== order(cur.products)) out.push("Product order changed");
    return out;
  }

  function drawChanges() {
    const box = $(".ed-changes", panel);
    if (!box) return;
    const list = changes();
    box.innerHTML = list.length
      ? `<b>${list.length} change${list.length > 1 ? "s" : ""} so far</b><ul>${list.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>`
      : `<b>No changes yet</b>`;
    const btn = $('[data-act="publish"]', panel);
    if (btn && !publishing) {
      btn.textContent = list.length ? `Publish ${list.length} change${list.length > 1 ? "s" : ""}` : "Nothing new to publish";
      btn.disabled = !list.length;
      $(".ed-unlock", panel).hidden ||= !list.length;
    }
  }


  /* ---------- Publish straight to the live site ---------- */

  const TOKEN_KEY = "gnarly-publish-token";
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function unlockToken(pw) {
    const r = await fetch("publish-key.json", { cache: "no-store" });
    if (!r.ok) throw new Error("Publishing isn't set up yet. Ask " + (S().shop.helper || "Trylen") + " to turn it on.");
    const k = await r.json();
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: b64d(k.salt), iterations: k.rounds }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    try {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(k.iv) }, key, b64d(k.data));
      return new TextDecoder().decode(plain);
    } catch {
      throw new Error("That password isn't right. Check it with " + (S().shop.helper || "Trylen") + ".");
    }
  }

  async function sha1(text) {
    const h = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function publish(pw) {
    if (publishing) return;
    const msg = $(".ed-pubmsg", panel), unlock = $(".ed-unlock", panel), btn = $('[data-act="publish"]', panel);
    const say = (t, bad) => { msg.textContent = t; msg.classList.toggle("bad", !!bad); };
    let token = localStorage.getItem(TOKEN_KEY);
    if (!token && pw === undefined) {
      unlock.hidden = false;
      $("[data-pw]", panel).focus();
      say("");
      return;
    }
    publishing = true;
    btn.disabled = true;
    btn.textContent = "Publishing…";
    try {
      if (!token) {
        say("Checking the password…");
        token = await unlockToken(pw);
        localStorage.setItem(TOKEN_KEY, token);
        unlock.hidden = true;
        $("[data-pw]", panel).value = "";
      }
      const repo = S().shop.repo || "Trylen22/gnarly-shop", branch = S().shop.branch || "main";
      const gh = async (path, opts = {}) => {
        const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
          ...opts,
          headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
        });
        if (r.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          throw new Error("The publish key has expired or was turned off. Ask " + (S().shop.helper || "Trylen") + " for a new one.");
        }
        if (r.status === 403 || r.status === 404) throw new Error("The publish key isn't allowed to save changes yet. Ask " + (S().shop.helper || "Trylen") + " to give it write access.");
        if (!r.ok) throw new Error(`GitHub said no (${r.status}). Try again in a minute.`);
        return r.json();
      };

      // 1. her photos become files; the design points at them
      say("Getting your photos ready…");
      const copy = JSON.parse(JSON.stringify(S()));
      delete copy.basedOn;
      const files = {}, cacheMap = {};
      const walk = async (v) => {
        if (typeof v === "string" && v.startsWith("data:image/")) {
          const m = v.match(/^data:image\/(\w+);base64,(.*)$/s);
          const ext = m[1] === "jpeg" ? "jpg" : m[1];
          const path = `img/u-${(await sha1(m[2])).slice(0, 12)}.${ext}`;
          files[path] = m[2];
          cacheMap[path] = v;
          return path;
        }
        if (Array.isArray(v)) { const out = []; for (const x of v) out.push(await walk(x)); return out; }
        if (v && typeof v === "object") { const out = {}; for (const k in v) out[k] = await walk(v[k]); return out; }
        return v;
      };
      const design = await walk(copy);
      design.version = new Date().toISOString().replace(/\.\d+Z$/, "+00:00");

      // 2. one commit with everything: only photos the site doesn't have yet are uploaded
      say("Connecting to the shop…");
      const ref = await gh(`/git/ref/heads/${branch}`);
      const head = await gh(`/git/commits/${ref.object.sha}`);
      const tree = await gh(`/git/trees/${head.tree.sha}?recursive=1`);
      const have = new Set(tree.tree.map((t) => t.path));
      const entries = [];
      const todo = Object.keys(files).filter((p) => !have.has(p));
      let n = 0;
      for (const path of todo) {
        say(`Uploading photo ${++n} of ${todo.length}…`);
        const blob = await gh("/git/blobs", { method: "POST", body: JSON.stringify({ content: files[path], encoding: "base64" }) });
        entries.push({ path, mode: "100644", type: "blob", sha: blob.sha });
      }
      say("Saving your design…");
      entries.push({ path: "design.json", mode: "100644", type: "blob", content: JSON.stringify(design, null, 1) + "\n" });
      const newTree = await gh("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: head.tree.sha, tree: entries }) });
      const list = changes();
      const commit = await gh("/git/commits", {
        method: "POST",
        body: JSON.stringify({
          message: `Riley's edits from Edit shop\n\n${list.length ? list.map((c) => "- " + c).join("\n") : "No listed changes."}`,
          tree: newTree.sha,
          parents: [head.sha],
          author: { name: "Riley (Edit shop)", email: "riley-edit-shop@users.noreply.github.com", date: new Date().toISOString() },
        }),
      });
      await gh(`/git/refs/heads/${branch}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });

      await G.published(design, cacheMap);
      draw();
      drawChanges();
      say("Published! Everyone will see it in about a minute.");
    } catch (e) {
      say(e.message || "Something went wrong. Try again.", true);
      if (!localStorage.getItem(TOKEN_KEY)) unlock.hidden = false;
    } finally {
      publishing = false;
      drawChanges();
    }
  }

  /* ---------- Save / share ---------- */

  function download() {
    const { basedOn, version, ...cur } = S();
    const data = JSON.stringify({ ...cur, changes: changes(), savedAt: new Date().toISOString() }, null, 1);
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "gnarly-design.json";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    G.toast("Downloaded gnarly-design.json.");
  }

  function importFile() {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "application/json,.json";
    inp.onchange = async () => {
      try {
        const obj = JSON.parse(await inp.files[0].text());
        if (!obj || !Array.isArray(obj.products)) throw new Error();
        await G.load(obj);
        openSlug = null;
        draw();
        G.toast("Design opened.");
      } catch {
        G.toast("That file isn't a Gnarly Shop design.");
      }
    };
    inp.click();
  }

  document.addEventListener("gnarly:ready", () => {
    G = window.GNARLY;
    build();
  });
})();
