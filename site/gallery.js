"use strict";

const gallery = [...document.querySelectorAll(".shot")];
const dialog = document.querySelector("#gallery-dialog");
const photo = document.querySelector("#photo");
const title = document.querySelector("#photo-title");
let position = 0;
let trigger;

function showPicture(index) {
  position = (index + gallery.length) % gallery.length;
  const shot = gallery[position];
  const text = shot.querySelector("strong").textContent;
  photo.src = shot.href;
  photo.alt = text;
  title.textContent = text;
}

if (typeof dialog.showModal === "function") {
  gallery.forEach((shot, index) => {
    shot.addEventListener("click", event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      trigger = shot;
      showPicture(index);
      dialog.showModal();
    });
  });
  document.querySelector("#previous").addEventListener("click", () => showPicture(position - 1));
  document.querySelector("#next").addEventListener("click", () => showPicture(position + 1));
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") showPicture(position - 1);
    if (event.key === "ArrowRight") showPicture(position + 1);
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right
      || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => trigger?.focus());
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.documentElement.classList.add("motion");
  document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
}

let scheduled = false;
function updateScroll() {
  const root = document.documentElement;
  const distance = Math.max(1, root.scrollHeight - window.innerHeight);
  root.style.setProperty("--scroll", String(Math.min(1, Math.max(0, window.scrollY / distance))));
  root.style.setProperty("--hero-parallax", reducedMotion.matches ? "0px" : `${Math.min(150, window.scrollY * .25)}px`);
  scheduled = false;
}
window.addEventListener("scroll", () => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateScroll);
}, { passive: true });
window.addEventListener("resize", updateScroll);
reducedMotion.addEventListener("change", updateScroll);
updateScroll();
