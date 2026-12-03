// turns the name's letters into outline commands for 3D extrusion
import * as fontkit from 'fontkit'; import fs from 'fs';
const b=fs.readFileSync('node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2');
let f=fontkit.create(b); console.log(f.variationAxes);
f=f.getVariation({wght:900,wdth:125});
const out={upm:f.unitsPerEm,cap:f.capHeight,g:{}};
for(const c of new Set('VEDANTHARNE23')){const g=f.glyphForCodePoint(c.codePointAt(0));
 out.g[c]={w:Math.round(g.advanceWidth),c:g.path.commands.map(k=>[k.command,...k.args.map(a=>Math.round(a))])};}
fs.writeFileSync('src/glyphs.json',JSON.stringify(out)); console.log(out.cap,out.upm,Object.entries(out.g).map(([k,v])=>k+v.w+':'+v.c.length).join(' '));
