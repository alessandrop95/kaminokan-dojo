/* Kami No Kan Dojo — comportamento del sito (nessuna dipendenza esterna) */
(() => {
  const root = document.querySelector('.knk');
  if (!root) return;
  const doc = document.documentElement;
  const $ = (sel, ctx = root) => ctx.querySelector(sel);
  const $$ = (sel, ctx = root) => Array.from(ctx.querySelectorAll(sel));
  const limita = (v, min, max) => Math.max(min, Math.min(max, v));
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // un solo interruttore spegne tutti gli ascoltatori della pagina
  const fine = new AbortController();
  window.knkFine = fine;
  const quando = (el, evento, fn, opzioni) => el.addEventListener(evento, fn, { ...opzioni, signal: fine.signal });

  // una foto coperta da un'animazione non si carica da sola: la si chiede in anticipo,
  // e il movimento parte quando la foto è pronta (al più tardi dopo un secondo e mezzo)
  const foto = (el) => (el.matches('img') ? [el] : $$('img', el));
  const prepara = (el) => foto(el).forEach((img) => { img.loading = 'eager'; });
  const mostra = (el) => {
    const mancano = foto(el).filter((img) => !img.complete);
    if (!mancano.length) { el.classList.add('in'); return; }
    Promise.race([
      Promise.all(mancano.map((img) => img.decode().catch(() => {}))),
      new Promise((ok) => { setTimeout(ok, 1500); }),
    ]).then(() => el.classList.add('in'));
  };

  // sito aperto dal computer con un doppio clic: "./" mostrerebbe la cartella
  if (window.location.protocol === 'file:') {
    $$('a[href="./"]').forEach((a) => a.setAttribute('href', 'index.html'));
  }

  /* ---------- scorrimento ----------
     Un solo ciclo legge le posizioni e aggiorna le variabili CSS:
     --prog barra in alto · --py parallasse · --p porte · --mx luce sul sole
     --ap paravento · --f cronologia · --v fascia · --k nuvole d'oro */
  const nav = $('.nav');
  const barra = $('.progress');
  const parallasse = calmo ? [] : $$('[data-px]');
  const rotoli = [];
  const morbidi = [];
  let daMostrare = calmo ? [] : $$('[data-rv]'); // con il movimento ridotto è tutto visibile da subito
  let daPreparare = calmo ? [] : $$('[data-rv], .stage').filter((el) => foto(el).length);
  let daIlluminare = calmo ? [] : $$('.sec.oro, .fascia, .invito, .trio');
  let ultimaY = window.scrollY;
  let ultimoT = 0;
  let raf = 0;
  let menuAperto = false;

  // valore che insegue lo scorrimento con un filo di inerzia
  const segui = (el, nome, misura) => { if (el && !calmo) morbidi.push({ el, nome, misura, ora: null }); };

  // su schermi bassissimi (telefono in orizzontale) le porte restano ferme e la sala segue sotto
  const porte = $('.gate');
  const misuraPorte = () => { if (porte && !calmo) porte.classList.toggle('gate--viva', window.innerHeight >= 500); };
  misuraPorte();
  quando(window, 'resize', misuraPorte);
  segui(porte, '--p', (r, vh) => limita(-r.top / Math.max(1, r.height - vh), 0, 1));
  // con il mouse, la luce sul sole d'oro si sposta insieme al puntatore
  let puntatore = 0;
  if (porte && window.matchMedia('(hover: hover)').matches) {
    segui(porte, '--mx', () => puntatore);
    quando(window, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse' || window.scrollY > window.innerHeight) return;
      puntatore = e.clientX / window.innerWidth - 0.5;
      chiedi();
    }, { passive: true });
  }
  $$('.kasumi').forEach((el) => segui(el, '--k', (r, vh) => limita((vh - r.top) / (vh * 1.15), 0, 1)));
  $$('[data-paravento]').forEach((el) => segui(el, '--ap', (r, vh) => limita((vh * 0.96 - r.top) / (vh * 0.6), 0, 1)));
  $$('.anni').forEach((el) => segui(el, '--f', (r, vh) => limita((vh * 0.62 - r.top) / r.height, 0, 1)));
  $$('.fascia').forEach((el) => segui(el, '--v', (r, vh) => limita((vh - r.top) / (vh + r.height), 0, 1)));

  /* ---------- scaglie di foglia d'oro ----------
     Si alzano quando il drago è dipinto e si staccano dal bordo delle porte mentre si aprono;
     cadono, luccicano girando su sé stesse e finiscono lì: a pagina ferma non si disegna nulla. */
  const fronte = calmo ? null : $('.gate__fronte');
  const scaglie = [];
  let tela = null;
  let pittura = 0;
  let ultimaP = null;
  const MAX = window.innerWidth < 700 ? 46 : 90;
  function semina(x, y, quante, spinta) {
    if (!tela) return;
    for (let i = 0; i < quante && scaglie.length < MAX; i += 1) {
      const lato = Math.random() < 0.72 ? 1 + Math.random() * 1.8 : 3 + Math.random() * 3.4;
      scaglie.push({
        x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 30, lato,
        vx: spinta * (0.3 + Math.random()) + (Math.random() - 0.5) * 16, vy: 8 + Math.random() * 20 + lato * 5,
        a: Math.random() * 6.3, va: (Math.random() - 0.5) * 2.4, b: Math.random() * 6.3, vb: 1.4 + Math.random() * 3.4,
        vita: 0, durata: 3.4 + Math.random() * 4.2, onda: Math.random() * 6.3,
      });
    }
    if (!pittura) { ultimaPittura = performance.now(); pittura = requestAnimationFrame(dipingiScaglie); }
  }
  let ultimaPittura = 0;
  function dipingiScaglie(t) {
    pittura = 0;
    const g = tela.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const L = fronte.clientWidth;
    const H = fronte.clientHeight;
    if (tela.width !== Math.round(L * dpr) || tela.height !== Math.round(H * dpr)) { tela.width = Math.round(L * dpr); tela.height = Math.round(H * dpr); }
    const s = Math.min(0.05, (t - ultimaPittura) / 1000);
    ultimaPittura = t;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, tela.width, tela.height);
    for (let i = scaglie.length - 1; i >= 0; i -= 1) {
      const f = scaglie[i];
      f.vita += s;
      f.vx *= 1 - 1.5 * s;
      f.x += (f.vx + Math.sin(f.onda + f.vita * 1.7) * 11) * s;
      f.y += f.vy * s;
      f.a += f.va * s;
      f.b += f.vb * s;
      if (f.vita > f.durata || f.y > H + 10) { scaglie.splice(i, 1); continue; }
      const luce = Math.cos(f.b);
      g.globalAlpha = Math.min(1, f.vita * 3, (f.durata - f.vita) * 1.2);
      g.fillStyle = luce > 0.86 ? '#fff4cf' : luce > 0.3 ? '#e3bb62' : luce > -0.4 ? '#c08f36' : '#8c6220';
      g.setTransform(Math.cos(f.a) * dpr, Math.sin(f.a) * dpr, -Math.sin(f.a) * dpr, Math.cos(f.a) * dpr, f.x * dpr, f.y * dpr);
      g.fillRect(-f.lato / 2, -f.lato * Math.max(0.16, Math.abs(luce)) / 2, f.lato, f.lato * Math.max(0.16, Math.abs(luce)));
    }
    if (scaglie.length && !document.hidden) pittura = requestAnimationFrame(dipingiScaglie); else { scaglie.length = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tela.width, tela.height); }
  }
  // lo scorrimento apre le porte: le scaglie cadono dal bordo che si muove
  function scuoti(p) {
    const mossa = ultimaP === null ? 0 : p - ultimaP;
    ultimaP = p;
    if (!tela || Math.abs(mossa) < 0.0015 || !porte.classList.contains('gate--viva')) return;
    const a = limita((p - 0.04) / 0.5, 0, 1);
    const aperta = a * a * (3 - 2 * a);
    if (aperta <= 0 || aperta >= 0.99) return;
    const L = fronte.clientWidth;
    const H = fronte.clientHeight;
    const quante = Math.min(3, 1 + Math.abs(mossa) * 60);
    const verso = Math.sign(mossa) * 46;
    if (L > 860) {
      semina(L * (0.5 - aperta * 0.5), Math.random() * H * 0.8, quante, -verso);
      semina(L * (0.5 + aperta * 0.5), Math.random() * H * 0.8, quante, verso);
    } else semina(L * (1 - aperta), Math.random() * H * 0.8, quante, -verso);
  }
  if (fronte) {
    tela = document.createElement('canvas');
    tela.className = 'scaglie';
    tela.setAttribute('aria-hidden', 'true');
    $('.gate__porta--r', fronte).after(tela);
    const soffio = setTimeout(() => {
      const sole = $$('.gate__sole', fronte).map((el) => el.getBoundingClientRect()).find((q) => q.width && q.right > 0);
      if (!sole || window.scrollY > 60) return;
      for (let i = 0; i < 26; i += 1) semina(sole.left + Math.random() * sole.width, sole.top + Math.random() * sole.height * 0.7, 1, (Math.random() - 0.5) * 60);
    }, 1900);
    fine.signal.addEventListener('abort', () => { clearTimeout(soffio); cancelAnimationFrame(pittura); });
  }

  function ciclo(t) {
    raf = 0;
    const vh = window.innerHeight;
    const y = window.scrollY;
    const corsa = doc.scrollHeight - vh;
    const passo = 1 - Math.exp(-Math.min(64, t - ultimoT || 16) / 85);
    let ancora = false;
    ultimoT = t;

    daPreparare = daPreparare.filter((el) => {
      if (el.getBoundingClientRect().top > vh * 2.4) return true;
      prepara(el);
      return false;
    });
    daMostrare = daMostrare.filter((el) => {
      if (corsa >= 8 && el.getBoundingClientRect().top >= vh * 0.88 && y < corsa - 4) return true;
      mostra(el);
      return false;
    });
    daIlluminare = daIlluminare.filter((el) => {
      if (el.getBoundingClientRect().top >= vh * 0.8 && y < corsa - 4) return true;
      el.classList.add('lume');
      return false;
    });
    for (const el of parallasse) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const giro = limita((r.top + r.height / 2 - vh / 2) / ((vh + r.height) / 2), -1, 1);
      el.style.setProperty('--py', (giro * r.height * parseFloat(el.dataset.px)).toFixed(1) + 'px');
    }
    for (const m of morbidi) {
      const r = m.el.getBoundingClientRect();
      if (m.ora !== null && (r.bottom < -400 || r.top > vh + 400)) continue;
      const meta = m.misura(r, vh);
      const d = m.ora === null ? 0 : meta - m.ora;
      m.ora = Math.abs(d) < 0.0008 ? meta : m.ora + d * passo;
      if (m.ora !== meta) ancora = true;
      m.el.style.setProperty(m.nome, m.ora.toFixed(4));
      if (m.el === porte && m.nome === '--p') {
        porte.classList.toggle('is-aperta', m.ora > 0.3);
        scuoti(m.ora);
      }
    }
    rotoli.forEach((segna) => segna(vh));
    if (barra) barra.style.setProperty('--prog', corsa < 8 ? 0 : Math.min(1, y / corsa).toFixed(4));
    if (nav) {
      nav.classList.toggle('is-solid', y > 40);
      if (y !== ultimaY) nav.classList.toggle('is-hidden', !menuAperto && y > ultimaY && y > 420);
    }
    ultimaY = y;
    if (ancora) chiedi();
  }
  function chiedi() { if (!raf && !fine.signal.aborted) raf = requestAnimationFrame(ciclo); }
  quando(window, 'scroll', chiedi, { passive: true });
  quando(window, 'resize', chiedi);
  quando(window, 'load', chiedi);
  root.classList.toggle('is-live', !calmo);
  chiedi();

  /* ---------- menu del telefono: le porte si chiudono sulla pagina ---------- */
  const burger = $('.burger');
  const menu = $('.menu');
  const dietro = [$('main'), $('.foot')].filter(Boolean);
  function apriMenu(apri) {
    menuAperto = apri;
    nav.classList.toggle('is-open', apri);
    menu.classList.toggle('is-open', apri);
    burger.setAttribute('aria-expanded', String(apri));
    burger.setAttribute('aria-label', apri ? 'Chiudi il menu' : 'Apri il menu');
    doc.classList.toggle('no-scroll', apri);
    dietro.forEach((el) => { el.inert = apri; });
    if (apri) nav.classList.remove('is-hidden');
  }
  if (burger && menu) {
    quando(burger, 'click', () => apriMenu(!menuAperto));
    quando(menu, 'click', (e) => { if (e.target.closest('a')) apriMenu(false); });
    quando(window, 'keydown', (e) => { if (e.key === 'Escape' && menuAperto) { apriMenu(false); burger.focus(); } });
    quando(window.matchMedia('(min-width: 1241px)'), 'change', (e) => { if (e.matches) apriMenu(false); });
  }

  /* ---------- emaki: il rotolo di foto segue la pagina finché non lo si prende in mano ---------- */
  $$('.emaki').forEach((emaki) => {
    const vista = $('.emaki__vista', emaki);
    const cursore = $('.emaki__bar i', emaki);
    const corsa = () => vista.scrollWidth - vista.clientWidth;
    let libero = !calmo;
    const segna = () => {
      const spazio = cursore.parentElement.clientWidth - cursore.offsetWidth;
      cursore.style.setProperty('--x', (limita(vista.scrollLeft / Math.max(1, corsa()), 0, 1) * spazio).toFixed(1) + 'px');
    };
    const prendi = () => { libero = false; };
    rotoli.push((vh) => {
      const r = vista.getBoundingClientRect();
      if (!libero || r.bottom < 0 || r.top > vh) return;
      vista.scrollLeft = limita((vh - r.top) / (vh + r.height), 0, 1) * Math.min(corsa(), vista.clientWidth * 0.55);
    });
    quando(vista, 'scroll', segna, { passive: true });
    quando(vista, 'touchstart', prendi, { passive: true });
    quando(vista, 'wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) prendi(); }, { passive: true });
    quando(vista, 'keydown', prendi);
    $$('.tasto', emaki).forEach((tasto) => quando(tasto, 'click', () => {
      prendi();
      vista.scrollBy({ left: Number(tasto.dataset.verso) * vista.clientWidth * 0.7, behavior: calmo ? 'auto' : 'smooth' });
    }));
    // con il mouse si trascina come un rotolo vero
    let da = null;
    let velocita = 0;
    quando(vista, 'pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      prendi();
      da = { x: e.clientX, s: vista.scrollLeft };
      velocita = 0;
      vista.setPointerCapture(e.pointerId);
      vista.classList.add('is-presa');
    });
    quando(vista, 'pointermove', (e) => {
      if (!da) return;
      const nuovo = da.s - (e.clientX - da.x);
      velocita = nuovo - vista.scrollLeft;
      vista.scrollLeft = nuovo;
    });
    const lascia = () => {
      if (!da) return;
      da = null;
      vista.classList.remove('is-presa');
      if (!calmo && Math.abs(velocita) > 3) vista.scrollBy({ left: velocita * 14, behavior: 'smooth' });
    };
    quando(vista, 'pointerup', lascia);
    quando(vista, 'pointercancel', lascia);
    segna();
  });

  /* ---------- Bushidō: le sette virtù si alternano; quando se ne sceglie una, si fermano lì ---------- */
  const palco = $('.stage');
  if (palco) {
    const kanji = $$('.glyph', palco);
    const virtu = $$('.virtue');
    const anello = $('.stage__prog', palco);
    let attuale = 0;
    let giro = 0;
    let timer = 0;
    let scelta = false;
    const mostra = (i) => {
      attuale = i;
      kanji.forEach((k, n) => k.classList.toggle('is-active', n === i));
      virtu.forEach((v, n) => {
        v.classList.toggle('is-active', n === i);
        v.setAttribute('aria-expanded', String(n === i));
      });
      giro += 1; // alternare .a e .b fa ripartire il cerchio
      anello.classList.toggle('a', giro % 2 === 1);
      anello.classList.toggle('b', giro % 2 === 0);
    };
    const ferma = () => { clearInterval(timer); timer = 0; };
    const parti = () => {
      if (timer || scelta || calmo) return;
      mostra(attuale);
      timer = setInterval(() => mostra((attuale + 1) % kanji.length), 5600);
    };
    virtu.forEach((v, n) => quando(v, 'click', () => {
      scelta = true;
      ferma();
      anello.classList.add('is-ferma');
      mostra(n);
    }));
    mostra(0);
    const occhio = new IntersectionObserver((voci) => { if (voci[0].isIntersecting) parti(); else ferma(); }, { threshold: 0.35 });
    occhio.observe(palco);
    fine.signal.addEventListener('abort', () => { ferma(); occhio.disconnect(); });
  }

  /* ---------- testo che si apre (Katsugen Undo) ---------- */
  $$('[data-fold-toggle]').forEach((btn) => {
    const fold = btn.parentElement.querySelector('.fold');
    const label = btn.querySelector('span');
    const chiuso = label.textContent;
    quando(btn, 'click', () => {
      const apri = !fold.classList.contains('is-open');
      fold.classList.toggle('is-open', apri);
      btn.setAttribute('aria-expanded', String(apri));
      label.textContent = apri ? 'Chiudi il testo' : chiuso;
    });
  });

  /* ---------- galleria: filtri e foto ingrandita ---------- */
  const griglia = $('.masonry');
  const box = $('.lightbox');
  if (griglia && box) {
    const scatti = $$('.shot', griglia);
    const filtri = $$('.chip');
    const img = $('[data-lb="img"]', box);
    const didascalia = $('[data-lb="cap"]', box);
    let visibili = scatti;
    let indice = -1;
    let origine = null;

    filtri.forEach((filtro) => quando(filtro, 'click', () => {
      const f = filtro.dataset.filter;
      filtri.forEach((c) => {
        c.classList.toggle('is-on', c === filtro);
        c.setAttribute('aria-pressed', String(c === filtro));
      });
      scatti.forEach((s) => { s.hidden = f !== 'all' && s.dataset.cat !== f; s.classList.add('in'); });
      visibili = scatti.filter((s) => !s.hidden);
      griglia.classList.toggle('a');
      griglia.classList.toggle('b');
      const sopra = griglia.getBoundingClientRect().top;
      if (sopra < 0) window.scrollBy({ top: sopra - 170, behavior: 'instant' }); // si riparte dalla prima foto del gruppo
      chiedi();
    }));

    const dipingi = () => {
      const foto = visibili[indice].querySelector('img');
      img.removeAttribute('srcset');
      if (foto.srcset) { img.sizes = '100vw'; img.srcset = foto.srcset; }
      img.src = foto.src;
      img.alt = foto.alt;
      didascalia.textContent = foto.alt + ' · ' + (indice + 1) + ' / ' + visibili.length;
    };
    const apri = (i, da) => {
      indice = i;
      origine = da;
      dipingi();
      box.classList.add('is-open');
      doc.classList.add('no-scroll');
      dietro.concat(nav).forEach((el) => { el.inert = true; });
      $('[data-lb="close"]', box).focus();
    };
    const chiudi = () => {
      box.classList.remove('is-open');
      doc.classList.remove('no-scroll');
      dietro.concat(nav).forEach((el) => { el.inert = false; });
      indice = -1;
      if (origine) origine.focus();
    };
    const vai = (d) => { indice = (indice + d + visibili.length) % visibili.length; dipingi(); };

    scatti.forEach((s) => quando(s, 'click', () => apri(visibili.indexOf(s), s)));
    quando($('[data-lb="close"]', box), 'click', chiudi);
    quando($('[data-lb="prev"]', box), 'click', () => vai(-1));
    quando($('[data-lb="next"]', box), 'click', () => vai(1));
    quando(box, 'click', (e) => { if (e.target === box) chiudi(); });
    quando(window, 'keydown', (e) => {
      if (indice < 0) return;
      if (e.key === 'Escape') chiudi();
      if (e.key === 'ArrowLeft') vai(-1);
      if (e.key === 'ArrowRight') vai(1);
    });
    let tocco = null;
    quando(box, 'touchstart', (e) => { tocco = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    quando(box, 'touchend', (e) => {
      if (tocco === null) return;
      const d = e.changedTouches[0].clientX - tocco;
      tocco = null;
      if (Math.abs(d) > 45) vai(d < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---------- modulo contatti: apre il programma di posta con il messaggio già scritto ---------- */
  const form = $('form.form');
  if (form) {
    quando(form, 'submit', (e) => {
      e.preventDefault();
      const dati = new FormData(form);
      const disciplina = dati.get('disciplina');
      const oggetto = 'Richiesta informazioni dal sito' + (disciplina ? ' — ' + disciplina : '');
      const corpo = [dati.get('messaggio') || '', '', dati.get('nome'), dati.get('email')].join('\n');
      window.location.href = form.getAttribute('action')
        + '?subject=' + encodeURIComponent(oggetto)
        + '&body=' + encodeURIComponent(corpo);
      const ok = $('.form__ok', form);
      if (ok) ok.hidden = false;
    });
  }
})();
