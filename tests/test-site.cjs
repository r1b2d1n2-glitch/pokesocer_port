const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../site/releases.js'), 'utf8');
class Element {
  children = [];
  textContent = '';
  replaceChildren() { this.children = []; }
  append(...children) { this.children.push(...children); }
  setAttribute() {}
  addEventListener(_name, listener) { this.listener = listener; }
}
async function verify(latest) {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  vm.runInNewContext(source, {
    document: { getElementById: element, querySelectorAll: () => [], documentElement: {}, createElement: () => new Element() },
    navigator: { language: 'es-ES', platform: 'Linux x86_64' },
    Intl,
    fetch: async url => url.endsWith('/latest') ? latest : { ok: true, json: async () => ({stargazers_count: 7}) },
  });
  await new Promise(resolve => setImmediate(resolve));
  return element;
}
(async () => {
  let elem = await verify({status:404});
  assert.match(elem('release-status').textContent, /Aún no hay/);
  assert.equal(elem('files').children.length, 0);
  elem('language').listener();
  assert.match(elem('release-status').textContent, /no stable release/);
  const base = 'https://github.com/r1b2d1n2-glitch/pokessocer_port/releases/download/v1.0.0/';
  elem = await verify({ok:true,json:async()=>({tag_name:'v1.0.0',published_at:'2026-12-05',body:'Cambios',assets:[
    {name:'Windows.zip',browser_download_url:base+'Windows.zip',download_count:1},
    {name:'Linux.AppImage',browser_download_url:base+'Linux.AppImage',download_count:2},
    {name:'Archivo falso',browser_download_url:'https://example.com/archivo',download_count:3},
  ]})});
  assert.equal(elem('files').children.length, 2);
  assert.equal(elem('files').children[0].children[0].textContent, 'Linux.AppImage');
  assert.equal(elem('changes').textContent, 'Cambios');
  assert.equal(elem('stars').textContent, '7 estrellas');
  console.log('Página: estado sin release, idioma, datos de release y prioridad por sistema verificados con datos simulados.');
})().catch(error => { console.error(error); process.exitCode = 1; });
