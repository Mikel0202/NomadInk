/* Entiende una frase como "esta noche en Topa para cuatro a las nueve y media". Sin servidores ni IA. */
const Voz = (() => {
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9: ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
  const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const N = '(\\d{1,2}|' + Object.keys(NUM).join('|') + ')', num = x => NUM[x] || +x, p2 = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const TIPOS = { Sushi: 'sushi japones ramen nikkei', Hamburguesas: 'hamburguesa hamburguesas burger burguer', Italiano: 'italiano pizza pasta', Mexicano: 'mexicano tacos', Venezolano: 'venezolano arepa arepas', Elegante: 'elegante especial', Desayunos: 'desayuno desayunar cafe churros', Asador: 'asador brasa chuleta chuleton txuleta sidreria', 'Pintxos y bares': 'pintxos pintxo pinchos tapas', Pescado: 'pescado marisco', 'Asiático': 'chino tailandes thai coreano asiatico', Indio: 'indio', Kebab: 'kebab', Vegetariano: 'vegetariano vegano poke', Latino: 'peruano argentino colombiano latino' };
  /* Formas en que el dictado suele escribir algunos nombres */
  const ALIAS = { 'la hamburguesia': 'burgesia', hamburguesia: 'burgesia', 'la burguesia': 'burgesia', burguesia: 'burgesia', 'malum rex': 'malun rex', 'rosi la loca': 'rosi la loka', nam: 'nam', cai: 'kai', quiai: 'kai', zumare: 'zmare' };
  const VACIAS = new Set('en el la los las de del al a para por y e un una con mi me quiero queria quisiera reserva reservar reservame mesa restaurante cenar cena sitio favor porfa busca buscame llama llamame personas hoy noche'.split(' '));
  function lev(a, b) { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let q = r[0]; r[0] = i; for (let j = 1; j <= b.length; j++) { const t = r[j]; r[j] = Math.min(r[j] + 1, r[j - 1] + 1, q + (a[i - 1] !== b[j - 1])); q = t } } return r[b.length] }
  const igual = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);

  function entender(frase, sitios, ahora = new Date()) {
    let q = ' ' + norm(frase) + ' '; const o = { dia: '', hora: '', gente: 0, ids: [], tipo: '', azar: false, duda: false };
    const quita = (re, f) => { const m = q.match(re); if (m && f(m) !== false) q = q.replace(m[0], ' ').replace(/^ */, ' '); return m };
    const mas = n => { const d = new Date(ahora); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d) };
    /* personas */
    quita(new RegExp(' (?:para |somos |seremos |vamos |vamos a ser )?' + N + ' (?:personas?|comensales|gente) '), m => { o.gente = num(m[1]) }) ||
      quita(new RegExp(' (?:somos|seremos|vamos a ser|vamos) ' + N + ' '), m => { o.gente = num(m[1]) }) ||
      quita(new RegExp(' para (?:los |las )?' + N + ' (?!de )'), m => { o.gente = num(m[1]) });
    if (o.gente > 12) o.gente = 12;
    /* hora */
    const pon = (h, min) => { if (h > 23 || min > 59) return false; if (h >= 1 && h < 12 && !/ de la manana /.test(q)) h += 12; o.hora = p2(h) + ':' + p2(min) };
    quita(/ (?:a las? |sobre las? )?(\d{1,2}):(\d{2}) (?:de la noche |de la tarde )?/, m => pon(+m[1], +m[2])) ||
      quita(new RegExp(' (?:a|sobre|hacia) las? ' + N + '(?: y (media|cuarto|diez|veinte|\\d{1,2})| menos (cuarto|diez|veinte)| (\\d{2}))? (?:de la noche |de la tarde )?'), m => {
        const M = { media: 30, cuarto: 15, diez: 10, veinte: 20 }; let h = num(m[1]), x = m[2] ? M[m[2]] ?? +m[2] : +(m[4] || 0); if (m[3]) { h--; x = 60 - M[m[3]] } return pon(h, x) });
    /* día */
    quita(/ pasado manana (?:por la noche )?/, () => { o.dia = mas(2) }) || quita(/ manana (?:por la noche |noche )?/, () => { o.dia = mas(1) }) ||
      quita(/ (?:para )?(?:hoy|esta noche) /, () => { o.dia = mas(0) }) ||
      quita(new RegExp(' (?:el )?(?:\\w+ )?(?:dia )?(\\d{1,2}) de (' + MES.join('|') + ') '), m => { const d = new Date(ahora.getFullYear(), MES.indexOf(m[2]), +m[1], 12); if (iso(d) < iso(ahora)) d.setFullYear(d.getFullYear() + 1); o.dia = iso(d) }) ||
      quita(/ (?:el )?dia (\d{1,2}) /, m => { const d = new Date(ahora.getFullYear(), ahora.getMonth(), +m[1], 12); if (iso(d) < iso(ahora)) d.setMonth(d.getMonth() + 1); o.dia = iso(d) }) ||
      quita(new RegExp(' (?:el |este |para el )?(' + DIAS.join('|') + ')(?: por la noche| que viene)? '), m => { o.dia = mas((DIAS.indexOf(m[1]) - ahora.getDay() + 7) % 7 || 7) });
    if (/ (sorprendeme|cualquiera|donde sea|lo que sea|elige tu) /.test(q)) o.azar = true;
    /* restaurante: compara cada nombre con cada trozo de la frase */
    for (const k in ALIAS) if (q.includes(' ' + k + ' ')) { q = q.replace(' ' + k + ' ', ' ' + ALIAS[k] + ' '); break }
    const w = q.trim().split(' ').filter(Boolean), abiertos = sitios.filter(r => !r.shut), puntos = [];
    const GEN = /^(bar|restaurante|restaurant|jatetxea|taberna|cafeteria|cafe|cerveceria|pizzeria|asador|sidreria|sagardotegia|erretegia|donostia|donosti|san|sebastian)$/;
    for (const r of abiertos) {
      const ent = norm(r.name.replace(/\(.*?\)/g, '')), full = r.extra ? ent.split(' ').filter(x => !GEN.test(x)).join(' ') || ent : ent, formas = [...new Set([full, ent, ...full.split(' o ')])].filter(Boolean); let best = 0;
      for (const n of formas) { const k = n.split(' ').length, pega = n.replace(/ /g, '');
        for (let L = Math.max(1, k - 1); L <= k + 1; L++) for (let i = 0; i + L <= w.length; i++) { const t = w.slice(i, i + L); if (t.every(x => VACIAS.has(x))) continue; best = Math.max(best, igual(t.join(''), pega) + (t.join('') === pega ? .1 + pega.length / 200 : 0)) } }
      const partes = full.split(' ').filter(x => x.length > 4 && !VACIAS.has(x) && !/^(asador|sushi|ramen|hotel|burger)$/.test(x)); if (!r.extra && best < .85 && partes.some(x => w.includes(x))) best = .85;
      if (!r.extra && best < .85 && full.split(' ').length > 1) for (let i = 0; i + 1 < w.length; i++) if (!VACIAS.has(w[i]) && full.startsWith(w[i] + ' ' + w[i + 1])) best = .86;
      const sitio = norm([r.barrio, r.city].join(' ')).split(' ').filter(x => x.length > 3); if (sitio.some(x => w.includes(x))) best += .04;
      if (r.extra) { if (best < .86) continue; if (norm(frase).includes(ent) && ent !== full) best += .05; best -= .04 } /* los del directorio piden el nombre casi exacto; ante la duda, gana tu lista */
      if (best >= .7) puntos.push([best, r]);
    }
    puntos.sort((a, b) => b[0] - a[0]);
    if (puntos.length) { const top = puntos[0][0]; o.ids = puntos.filter(x => x[0] >= top - .03).slice(0, 3).map(x => x[1].id); o.duda = top < .8 || o.ids.length > 1 }
    const exacto = puntos[0]?.[0] >= .85;
    if (!exacto) for (const t in TIPOS) if (TIPOS[t].split(' ').some(x => w.includes(x))) { o.tipo = t; o.ids = []; o.duda = false }
    return o;
  }
  return { entender, norm };
})();
if (typeof module !== 'undefined') module.exports = Voz;
