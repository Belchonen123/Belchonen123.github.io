// Theme toggle, lightbox and reveal for the case-study pages.
(() => {
  const $ = (s) => document.querySelector(s);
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
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    const text = $(b.dataset.copy).textContent.trim();
    const done = () => { b.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy"; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => { b.textContent = "Select and copy"; });
    else b.textContent = "Select and copy";
  });
  $(".theme").addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  $("#year").textContent = new Date().getFullYear();
})();
