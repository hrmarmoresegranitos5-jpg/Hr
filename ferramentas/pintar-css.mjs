// Repinta um .css antigo com a mesma regra do vidro-hr.js. Uso: node ferramentas/pintar-css.mjs styles.css padrao-hr.css
import fs from 'fs'; import vm from 'vm';
const g = {}; g.globalThis = g; vm.runInNewContext(fs.readFileSync(new URL('../vidro-hr.js', import.meta.url), 'utf8').replace("typeof window !== 'undefined' ? window : globalThis", 'globalThis'), g);
for (const f of process.argv.slice(2)) {
  let n = 0; const s = fs.readFileSync(f, 'utf8'), pre = s.split(/(\/\*[\s\S]*?\*\/)/);
  const decl = b => b.replace(/([{;]\s*)([a-z-]+)(\s*:\s*)([^;{}]+)(?=[;}])/g, (t, a, p, c, v) => { if (/data:/.test(v)) return t; const imp = /!important/.test(v) ? ' !important' : '', w = v.replace(/\s*!important/, '').trim(), k = g.HRPinta.pinta(p, w); if (k !== w) n++; return k === w ? t : a + p + c + k + imp; });
  const o = pre.map(b => b.startsWith('/*') ? b : b.replace(/([^{}]*)(\{[^{}]*\})/g, (t, sel, cor) => {
    if (/\.tx-|\.csw\b|\.cshine/.test(sel)) return t;                                    // textura das pedras é produto, não enfeite
    if (/background-clip\s*:\s*text/.test(cor)) cor = cor.replace(/([{;]\s*)(?:-webkit-)?background(?:-image|-clip|-size)?\s*:[^;}]+/g, '$1').replace(/-webkit-text-fill-color\s*:\s*[^;}]+/g, '-webkit-text-fill-color:currentColor').replace(/([{;]\s*)color\s*:\s*transparent/g, '$1color:var(--hr-tinta)');
    cor = decl(cor); if (/@|keyframes/.test(sel)) return sel + cor;
    const le = q => { const m = cor.match(new RegExp('[{;]\\s*' + q + '\\s*:\\s*([^;}]+)')); return m ? m[1].replace(/\s*!important/, '').trim() : ''; };
    g.HRPinta.bloco(le, (q, v) => { const x = new RegExp('([{;]\\s*' + q + '\\s*:\\s*)([^;}!]+)'); cor = x.test(cor) ? cor.replace(x, (t, a) => a + v) : cor.replace('{', '{' + q + ':' + v + ';'); n++; });
    return sel + cor;
  })).join('');
  fs.writeFileSync(f, o); console.log(f, n, 'cores trocadas');
}
