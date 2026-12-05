"use strict";

const repository = "r1b2d1n2-glitch/pokessocer_port";
const api = `https://api.github.com/repos/${repository}`;
const status = document.getElementById("release-status");
const files = document.getElementById("files");
const notes = document.getElementById("release-notes");
const languageButton = document.getElementById("language");
const messages = {
  es: { loading: "Consultando GitHub…", empty: "Aún no hay una versión estable publicada.", failed: "GitHub no respondió. Puedes consultar el repositorio.", downloads: "descargas", stars: "estrellas" },
  en: { loading: "Checking GitHub…", empty: "There is no stable release yet.", failed: "GitHub did not respond. You can check the repository.", downloads: "downloads", stars: "stars" },
};
let language = navigator.language.startsWith("es") ? "es" : "en";
let release;
let stars;
let state = "loading";

function render() {
  const copy = messages[language];
  document.documentElement.lang = language;
  document.querySelectorAll("[data-es]").forEach(node => { node.textContent = node.dataset[language]; });
  languageButton.textContent = language === "es" ? "EN" : "ES";
  languageButton.setAttribute("aria-label", language === "es" ? "Read in English" : "Leer en español");
  document.getElementById("stars").textContent = Number.isInteger(stars) ? `${stars} ${copy.stars}` : "";
  files.replaceChildren();
  notes.hidden = !release?.body;
  if (!release) {
    status.textContent = copy[state];
    return;
  }
  status.textContent = `${release.tag_name} · ${new Intl.DateTimeFormat(language, {dateStyle: "long"}).format(new Date(release.published_at))}`;
  document.getElementById("changes").textContent = release.body ?? "";
  const os = navigator.userAgentData?.platform || navigator.platform;
  const preferred = /Win/i.test(os) ? "Windows" : /Mac/i.test(os) ? "macOS" : /Linux/i.test(os) ? "Linux" : "";
  const rank = asset => Number(preferred && asset.name.includes(preferred));
  const assets = [...release.assets].sort((a, b) => rank(b) - rank(a));
  for (const asset of assets) {
    if (!asset.browser_download_url.startsWith(`https://github.com/${repository}/releases/download/`)) continue;
    const link = document.createElement("a");
    link.href = asset.browser_download_url;
    link.textContent = asset.name;
    const row = document.createElement("li");
    row.append(link, ` · ${asset.download_count} ${copy.downloads}`);
    files.append(row);
  }
}

languageButton.addEventListener("click", () => {
  language = language === "es" ? "en" : "es";
  render();
});
render();
fetch(`${api}/releases/latest`).then(async response => {
  if (response.status === 404) { state = "empty"; return; }
  if (!response.ok) throw new Error(response.statusText);
  release = await response.json();
}).catch(() => { state = "failed"; }).finally(render);
fetch(api).then(response => response.ok ? response.json() : null).then(result => {
  stars = result?.stargazers_count;
  render();
}).catch(() => {});
