// Собирает Kursk.html и Kursk.odt из tools/kursk.js.
// Запуск из корня репо: node tools/build.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const doc = require('./kursk.js');
const root = path.join(__dirname, '..');

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// `моно` -> куски [текст, моно?]
const parts = s => s.split('`').map((t, i) => [t, i % 2 === 1]).filter(([t]) => t);

// ---------- HTML ----------
const hi = s => parts(s).map(([t, m]) => m ? `<code>${esc(t)}</code>` : esc(t)).join('');
function html() {
  const body = doc.blocks.map(b => {
    if (b.epi) return `<figure class="epi"><figcaption>${esc(b.note)}</figcaption>` +
      `<blockquote>${b.epi.map(esc).join('<br>')}</blockquote><p class="src">${esc(b.src)}</p></figure>`;
    if (b.memorial) return `<section class="memorial">${b.memorial.map(l => `<p>${esc(l)}</p>`).join('')}</section>`;
    if (b.h) return `<h2>${esc(b.h)}</h2>`;
    if (b.p) return `<p>${hi(b.p)}</p>`;
    if (b.quote) return `<blockquote class="manifest">${hi(b.quote)}</blockquote>`;
    if (b.coord) return b.plain ? `<p class="sig"><code>${esc(b.coord)}</code></p>`
      : `<div class="coord" aria-label="Строка-координата"><span data-live>${esc(b.coord)}</span></div>`;
    if (b.ul) return `<ul>${b.ul.map(li => `<li>${hi(li)}</li>`).join('')}</ul>`;
    if (b.palette) return `<ul class="palette">${b.palette.map(([n, c]) =>
      `<li style="--c:${c}"><span class="sw"></span>${esc(n)} <code>${c}</code></li>`).join('')}</ul>`;
    throw new Error('unknown block ' + JSON.stringify(b));
  }).join('\n');
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kursk</title>
<style>
:root { --bg:#000; --fg:#d8d8d8; --dim:#8a8a8a; --serif:"PT Serif","Cormorant Garamond",Georgia,serif; --mono:"JetBrains Mono","IBM Plex Mono",Consolas,monospace; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font:17px/1.6 var(--serif); }
main { max-width: 46rem; margin: 0 auto; padding: 3rem 16px 5rem; }
h1 { font-weight: normal; font-size: 2.4rem; margin: 0 0 .2rem; letter-spacing: .02em; }
.byline, .made { color: var(--dim); font-size: .9rem; margin: 0; }
.made { margin-top: 3rem; }
h2 { font-weight: normal; font-size: 1.35rem; margin: 3rem 0 .8rem; color: #fff; }
.epi { margin: 2.4rem 0; }
.epi figcaption { color: var(--dim); font: .75rem/1.4 var(--mono); text-transform: uppercase; letter-spacing: .08em; }
.epi blockquote { margin: .5rem 0 .2rem; font-style: italic; font-size: 1.2rem; }
.epi .src { margin: 0 0 0 2rem; color: var(--dim); font-size: .9rem; }
.manifest { margin: 0; padding-left: 1rem; border-left: 1px solid #333; font-style: italic; }
code { font-family: var(--mono); font-size: .88em; color: #fff; }
ul { padding-left: 1.2rem; }
li { margin: .35rem 0; }
.coord { overflow: hidden; white-space: nowrap; margin: 1.2rem 0; padding: .6rem 0; border-top: 1px solid #111; border-bottom: 1px solid #111; }
.coord span { display: inline-block; font-family: var(--mono); font-size: .95rem; padding-left: 100%;
  animation: sail 90s linear infinite, pulse 13s ease-in-out infinite; }
@keyframes sail { from { transform: translateX(-100%); } to { transform: translateX(0); } }
@keyframes pulse { 0%,100% { color:#000; } 50% { color:#fff; } }
@media (prefers-reduced-motion: reduce) { .coord { white-space: normal; } .coord span { animation: none; padding-left: 0; color:#fff; } }
.memorial { margin: 2.2rem 0 1rem; color: #bbb; }
.memorial p { margin: .15rem 0; }
.memorial p:nth-child(2) { color: #fff; letter-spacing: .04em; margin-bottom: .5rem; }
.memorial p:first-child { color: #fff; letter-spacing: .04em; }
.sig { margin: .6rem 0 1rem; }
.palette { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: .4rem; }
.palette li { color: var(--c); margin: 0; }
.palette .sw { display: inline-block; width: .9em; height: .9em; margin-right: .5em; background: var(--c); vertical-align: -.1em; }
</style>
</head>
<body>
<main>
<h1>${esc(doc.title)}</h1>
<p class="byline">${esc(doc.byline)}</p>
${body}
<p class="made">${esc(doc.made)}</p>
</main>
<script>
// Строка-координата: момент и часовой пояс этой машины, без сети. Пример из канона — запасной вариант.
(function () {
  var el = document.querySelector('[data-live]'); if (!el || !window.Intl) return;
  var cosmos = el.textContent.split('.. ').slice(2).join('.. ');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var d = new Date(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    var day = d.toLocaleDateString('ru-RU', { weekday: 'short' }).replace('.', '');
    var mon = d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '');
    var abbr = (d.toLocaleTimeString('ru-RU', { timeZoneName: 'short' }).split(' ').pop()) || '';
    var off = -d.getTimezoneOffset(), sign = off < 0 ? '-' : '+'; off = Math.abs(off);
    var zone = tz + ' (' + abbr + ', ' + sign + pad(Math.floor(off / 60)) + pad(off % 60) + ')';
    el.textContent = day + ' ' + pad(d.getDate()) + ' ' + mon + ' ' + d.getFullYear() + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + '.. ' + zone + '.. ' + cosmos;
  }
  tick(); setInterval(tick, 15000);
})();
</script>
</body>
</html>
`;
}

// ---------- ODT ----------
const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" ' +
  'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" ' +
  'xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.3"';
const oi = s => parts(s).map(([t, m]) => m ? `<text:span text:style-name="Mono">${esc(t)}</text:span>` : esc(t)).join('');
function odtContent() {
  const pal = (doc.blocks.find(b => b.palette) || { palette: [] }).palette;
  const auto = pal.map(([, c], i) =>
    `<style:style style:name="C${i}" style:family="text"><style:text-properties fo:color="${c}" fo:font-weight="bold"/></style:style>`).join('');
  const body = doc.blocks.map(b => {
    if (b.epi) return `<text:p text:style-name="EpiNote">${esc(b.note)}</text:p>` +
      b.epi.map(l => `<text:p text:style-name="Epi">${esc(l)}</text:p>`).join('') +
      `<text:p text:style-name="EpiSrc">${esc(b.src)}</text:p>`;
    if (b.memorial) return b.memorial.map((l, i) => `<text:p text:style-name="${i > 1 ? 'Memo' : 'MemoHead'}">${esc(l)}</text:p>`).join('');
    if (b.h) return `<text:h text:style-name="H2" text:outline-level="2">${esc(b.h)}</text:h>`;
    if (b.p) return `<text:p text:style-name="Body">${oi(b.p)}</text:p>`;
    if (b.quote) return `<text:p text:style-name="Manifest">${oi(b.quote)}</text:p>`;
    if (b.coord) return `<text:p text:style-name="Coord">${esc(b.coord)}</text:p>`;
    if (b.ul) return b.ul.map(li => `<text:p text:style-name="Item">•<text:tab/>${oi(li)}</text:p>`).join('');
    if (b.palette) return b.palette.map(([n, c], i) =>
      `<text:p text:style-name="Item"><text:span text:style-name="C${i}">■</text:span><text:tab/>${esc(n)} <text:span text:style-name="Mono">${c}</text:span></text:p>`).join('');
    throw new Error('unknown block');
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content ${NS}><office:automatic-styles>${auto}</office:automatic-styles><office:body><office:text>` +
    `<text:h text:style-name="Title" text:outline-level="1">${esc(doc.title)}</text:h>` +
    `<text:p text:style-name="Byline">${esc(doc.byline)}</text:p>${body}` +
    `<text:p text:style-name="Byline">${esc(doc.made)}</text:p></office:text></office:body></office:document-content>`;
}
const pst = (name, para, txt, parent) =>
  `<style:style style:name="${name}" style:family="paragraph"${parent ? ` style:parent-style-name="${parent}"` : ''}>` +
  `<style:paragraph-properties ${para}/><style:text-properties ${txt}/></style:style>`;
const SERIF = 'style:font-name="PT Serif"', MONO = 'style:font-name="JetBrains Mono"';
const odtStyles = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${NS} xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"><office:font-face-decls>` +
  `<style:font-face style:name="PT Serif" svg:font-family="'PT Serif'" style:font-family-generic="roman"/>` +
  `<style:font-face style:name="JetBrains Mono" svg:font-family="'JetBrains Mono'" style:font-family-generic="modern" style:font-pitch="fixed"/>` +
  `</office:font-face-decls><office:styles>` +
  pst('Body', 'fo:margin-bottom="0.2cm" fo:line-height="140%"', `${SERIF} fo:font-size="11pt"`) +
  pst('Title', 'fo:margin-bottom="0.1cm"', `${SERIF} fo:font-size="24pt"`) +
  pst('Byline', 'fo:margin-bottom="0.6cm"', `${SERIF} fo:font-size="9pt" fo:color="#666666"`) +
  pst('H2', 'fo:margin-top="0.6cm" fo:margin-bottom="0.2cm" fo:keep-with-next="always"', `${SERIF} fo:font-size="15pt" fo:font-weight="bold"`) +
  pst('MemoHead', 'fo:margin-top="0.4cm" fo:margin-bottom="0.15cm"', `${SERIF} fo:font-size="12pt"`) +
  pst('Memo', 'fo:margin-bottom="0.05cm"', `${SERIF} fo:font-size="11pt" fo:color="#444444"`) +
  pst('EpiNote', 'fo:margin-top="0.5cm"', `${MONO} fo:font-size="7pt" fo:color="#888888" fo:text-transform="uppercase"`) +
  pst('Epi', 'fo:margin-left="0.5cm"', `${SERIF} fo:font-size="12pt" fo:font-style="italic"`) +
  pst('EpiSrc', 'fo:margin-left="1.5cm"', `${SERIF} fo:font-size="9.5pt" fo:color="#666666"`) +
  pst('Manifest', 'fo:margin-left="0.6cm" fo:line-height="140%"', `${SERIF} fo:font-size="11pt" fo:font-style="italic"`) +
  pst('Coord', 'fo:margin-top="0.2cm" fo:margin-bottom="0.3cm" fo:background-color="#000000" fo:padding="0.2cm"', `${MONO} fo:font-size="8.5pt" fo:color="#FFFFFF"`) +
  `<style:style style:name="Item" style:family="paragraph" style:parent-style-name="Body"><style:paragraph-properties fo:margin-left="0.6cm" fo:text-indent="-0.6cm" fo:margin-bottom="0.1cm"><style:tab-stops><style:tab-stop style:position="0cm"/></style:tab-stops></style:paragraph-properties></style:style>` +
  `<style:style style:name="Mono" style:family="text"><style:text-properties ${MONO} fo:font-size="9.5pt"/></style:style>` +
  `</office:styles></office:document-styles>`;
const odtMeta = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta ${NS}><office:meta><dc:title>${esc(doc.title)}</dc:title><meta:initial-creator>Vitaly-vilix</meta:initial-creator></office:meta></office:document-meta>`;
const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">` +
  `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>` +
  ['content.xml', 'styles.xml', 'meta.xml'].map(f => `<manifest:file-entry manifest:full-path="${f}" manifest:media-type="text/xml"/>`).join('') +
  `</manifest:manifest>`;

// ZIP: mimetype первым и STORED, остальное deflate.
function zip(entries) {
  const locals = [], central = []; let offset = 0;
  const dosDate = (2026 - 1980) << 9 | 12 << 5 | 1;
  for (const [name, str] of entries) {
    const data = Buffer.from(str, 'utf8'), stored = name === 'mimetype';
    const body = stored ? data : zlib.deflateRawSync(data, { level: 9 });
    const crc = zlib.crc32(data) >>> 0, fn = Buffer.from(name, 'utf8');
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(stored ? 0 : 8, 8);
    lh.writeUInt16LE(dosDate, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(fn.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(stored ? 0 : 8, 10); ch.writeUInt16LE(dosDate, 14); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(fn.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, fn, body); central.push(ch, fn); offset += lh.length + fn.length + body.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

fs.writeFileSync(path.join(root, 'Kursk.html'), html());
fs.writeFileSync(path.join(root, 'Kursk.odt'), zip([
  ['mimetype', 'application/vnd.oasis.opendocument.text'],
  ['content.xml', odtContent()], ['styles.xml', odtStyles], ['meta.xml', odtMeta], ['META-INF/manifest.xml', manifest],
]));
console.log('Kursk.html, Kursk.odt — собраны');
