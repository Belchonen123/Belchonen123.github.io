(() => {
  const { featured, games, more } = window.PORTFOLIO;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const shot = (id) => `assets/shots/${id}.webp`;
  const links = (p) => `
    <div class="links">` +
    (p.slug ? `<a class="link" href="work/${p.slug}.html">Read the case study →</a>` : "") +
    (p.live ? `<a class="link${p.slug ? " quiet" : ""}" href="${p.live}" target="_blank" rel="noopener">Open live ↗</a>` : "") +
    (p.code ? `<a class="link quiet" href="${p.code}" target="_blank" rel="noopener">Code ↗</a>` : "") +
    `</div>`;
  // Screenshot reel (each row duplicated so the loop is seamless)
  const reelShots = [...featured, ...more].filter((p) => p.shot).map((p) => p.shot);
  const half = Math.ceil(reelShots.length / 2);
  const row = (ids) => [...ids, ...ids].map((id) => `<img src="${shot(id)}" alt="" loading="lazy" decoding="async">`).join("");
  $('[data-reel="a"]').innerHTML = row(reelShots.slice(0, half));
  $('[data-reel="b"]').innerHTML = row(reelShots.slice(half));
  // Pause control for the moving reel
  const reel = $(".reel");
  const reelToggle = $(".reel-toggle");
  if (reel && reelToggle) reelToggle.addEventListener("click", () => {
    reelToggle.setAttribute("aria-pressed", reel.classList.toggle("paused"));
  });
  // Featured case studies
  $("#cases").innerHTML = featured.map((p, i) => `
    <article class="case reveal">
      <div class="case-media">
        <button type="button" class="browser"${p.shot ? ` data-zoom="${shot(p.shot)}"` : ""} data-caption="${esc(p.name)}" aria-label="Enlarge screenshot of ${esc(p.name)}">
          <div class="browser-bar"><i></i><i></i><i></i><span>${esc(p.host)}</span></div>
          ${p.shot ? `<img src="${shot(p.shot)}" alt="Screenshot of ${esc(p.name)}" loading="lazy" decoding="async">` : `<div class="card-thumb blank" aria-hidden="true">${esc(p.name[0])}</div>`}
        </button>
      </div>
      <div class="case-body">
        <span class="case-idx">${String(i + 1).padStart(2, "0")}</span><span class="case-kind">${esc(p.kind)}</span>
        <h3><a href="work/${p.slug}.html">${esc(p.name)}</a></h3>
        <p class="lede">${esc(p.lede)}</p>
        <ul class="facts">${p.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        <div class="tags">${p.stack.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
        ${links(p)}
      </div>
    </article>`).join("");
  // Games
  $("#games-grid").innerHTML = games.map((g) => `
    <a class="game reveal" href="games.html#${g.id}">
      <img src="assets/games/${g.img}.webp" alt="In-game screenshot of ${esc(g.name)}" loading="lazy" decoding="async">
      <div class="game-info"><b>${esc(g.name)}</b><small>${esc(g.engine)}</small><span>${esc(g.note)}</span></div>
    </a>`).join("");
  // More work + filters
  const cats = ["All", ...new Set(more.map((p) => p.cat))];
  $("#filters").innerHTML = cats.map((c, i) => `<button type="button" class="chip" aria-pressed="${i === 0}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  $("#more-grid").innerHTML = more.map((p) => `
    <article class="card" data-cat="${esc(p.cat)}">
      ${p.shot
        ? `<button type="button" class="card-thumb" data-zoom="${shot(p.shot)}" data-caption="${esc(p.name)}" aria-label="Enlarge screenshot of ${esc(p.name)}"><img src="${shot(p.shot)}" alt="" loading="lazy" decoding="async"></button>`
        : `<div class="card-thumb blank" aria-hidden="true">${esc(p.name[0])}</div>`}
      <div class="card-body">
        <span class="card-cat">${esc(p.cat)} · ${p.live ? "Live" : "Code only"}</span>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.note)}</p>
        ${links(p)}
      </div>
    </article>`).join("");
  $("#filters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === chip));
    document.querySelectorAll(".card").forEach((c) => {
      c.hidden = chip.dataset.cat !== "All" && c.dataset.cat !== chip.dataset.cat;
    });
  });
  // Lightbox
  const box = $("#lightbox");
  document.addEventListener("click", (e) => {
    const z = e.target.closest("[data-zoom]");
    if (z) {
      box.querySelector("img").src = z.dataset.zoom;
      box.querySelector("img").alt = z.dataset.caption;
      box.querySelector("p").textContent = z.dataset.caption;
      box.showModal();
    } else if (e.target === box || e.target.closest(".lightbox-close")) {
      box.close();
    }
  });
  // Theme toggle
  $(".theme").addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });
  // Scroll reveal
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  $("#year").textContent = new Date().getFullYear();
})();
