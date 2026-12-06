/* Pagina personale: legge lo stato (GET) e invia le azioni (POST) solo dopo un clic. */
(function () {
  var L = window.KaikanLogic;
  var API = window.KAIKAN_API;
  var token = new URLSearchParams(location.search).get('t') || '';
  var $ = function (id) { return document.getElementById(id); };
  var vista = null;

  // ---- comunicazione con lo script -------------------------------------------------
  function leggi() {
    if (API === 'mock') return Promise.resolve(Mock.leggi(token));
    return fetch(API + '?t=' + encodeURIComponent(token)).then(function (r) { return r.json(); });
  }
  function invia(azione) {
    var corpo = { t: token, tipo: azione.tipo, ospiti: azione.ospiti };
    if (API === 'mock') return Promise.resolve(Mock.invia(corpo));
    // stringa → Content-Type text/plain: nessuna richiesta preliminare CORS
    return fetch(API, { method: 'POST', body: JSON.stringify(corpo) }).then(function (r) { return r.json(); });
  }

  // ---- rendering -------------------------------------------------------------------
  function el(tag, attrs, testo) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (testo !== undefined) e.textContent = testo;
    return e;
  }
  function bottone(classe, testo, onclick) {
    var b = el('button', { type: 'button', class: classe }, testo);
    b.addEventListener('click', onclick);
    return b;
  }

  function avviso(testo, errore) {
    var a = $('avviso');
    a.textContent = testo || '';
    a.hidden = !testo;
    a.className = 'avviso' + (errore ? ' errore' : '');
  }

  function mostraErrore(codice) {
    $('lanterna').setAttribute('data-stato', 'spenta');
    $('saluto').textContent = '';
    $('titolo').textContent = 'Non riusciamo a mostrarti la tua iscrizione.';
    avviso(L.messaggioErrore(codice), true);
    $('evento').hidden = true;
    $('azioni').replaceChildren();
  }

  function mostra(v) {
    vista = v;
    $('saluto').textContent = 'Ciao ' + v.nome + ',';
    $('titolo').textContent = L.testoStato(v);
    // piccolo ritardo: la lanterna si accende dopo il primo disegno della pagina
    requestAnimationFrame(function () { $('lanterna').setAttribute('data-stato', L.lanterna(v.stato)); });
    $('quando').textContent = v.evento.data + ', ' + v.evento.orario;
    $('dove').textContent = v.evento.luogo;
    $('evento').hidden = false;
    mostraAzioni();
  }

  function etichetta(tipo) {
    var inCoda = vista.stato === 'IN_CODA';
    return {
      VENGO: 'Sì, vengo',
      NON_VENGO: 'Non vengo',
      RIDUCI: 'Riduci gli ospiti',
      DISDICI: inCoda ? "Esci dalla lista d'attesa" : 'Disdici la partecipazione'
    }[tipo];
  }

  function mostraAzioni() {
    var box = $('azioni');
    box.replaceChildren();
    var classi = { VENGO: 'primario', NON_VENGO: 'secondario', RIDUCI: 'secondario', DISDICI: 'pericolo' };
    var ordine = ['VENGO', 'RIDUCI', 'NON_VENGO', 'DISDICI'];
    vista.azioni.slice().sort(function (x, y) { return ordine.indexOf(x) - ordine.indexOf(y); }).forEach(function (tipo) {
      box.appendChild(bottone(classi[tipo], etichetta(tipo), function () { apriPannello(tipo); }));
    });
    if (vista.stato === 'CANCELLATO' && vista.iscrizioniAperte && vista.linkForm) {
      var p = el('p');
      p.appendChild(document.createTextNode('Hai cambiato idea? '));
      p.appendChild(el('a', { href: vista.linkForm }, 'Iscriviti di nuovo'));
      box.appendChild(p);
    }
  }

  function selettoreOspiti(tipo, testoPrima, testoDopo, predefinito) {
    var label = el('label');
    label.appendChild(document.createTextNode(testoPrima));
    var sel = el('select', { id: 'ospiti' });
    L.opzioniOspiti(vista, tipo).forEach(function (n) {
      var o = el('option', { value: String(n) }, String(n));
      if (n === predefinito) o.selected = true;
      sel.appendChild(o);
    });
    label.appendChild(sel);
    label.appendChild(document.createTextNode(testoDopo));
    return { label: label, sel: sel };
  }

  function apriPannello(tipo) {
    var box = $('azioni');
    box.replaceChildren();
    var pannello = el('div', { class: 'pannello' });
    var riga = el('div', { class: 'riga' });
    var leggiOspiti = function () { return undefined; };
    var conferma;

    if (tipo === 'DISDICI') {
      var posti = 1 + vista.ospitiConfermati + vista.ospitiInCoda;
      pannello.appendChild(el('p', {}, vista.stato === 'IN_CODA'
        ? "Vuoi uscire dalla lista d'attesa? Non riceverai più un posto per questo incontro."
        : 'Vuoi disdire? ' + (posti === 1 ? 'Il tuo posto passa' : 'I tuoi ' + posti + ' posti passano') + " a chi è in lista d'attesa."));
      conferma = bottone('pericolo deciso', vista.stato === 'IN_CODA' ? "Sì, esco dalla lista" : 'Sì, disdici', null);
    } else if (tipo === 'RIDUCI') {
      var tot = vista.ospitiConfermati + vista.ospitiInCoda;
      var s = selettoreOspiti('RIDUCI', 'Porterò ', ' ospiti invece di ' + tot + '.', 0);
      pannello.appendChild(s.label);
      leggiOspiti = function () { return Number(s.sel.value); };
      conferma = bottone('primario', 'Conferma la riduzione', null);
    } else if (tipo === 'VENGO') {
      var s2 = selettoreOspiti('VENGO', 'Porto ', ' ospiti (escluso me).', vista.ospitiForse);
      pannello.appendChild(s2.label);
      pannello.appendChild(el('p', {}, "Se i posti sono esauriti entri in lista d'attesa e ti scriviamo quando si libera un posto."));
      leggiOspiti = function () { return Number(s2.sel.value); };
      conferma = bottone('primario', 'Conferma: vengo', null);
    } else {
      pannello.appendChild(el('p', {}, 'Confermi che non verrai?'));
      conferma = bottone('secondario', 'Sì, non vengo', null);
    }

    var annulla = bottone('secondario', 'Annulla', function () { avviso(''); mostraAzioni(); });
    conferma.addEventListener('click', function () {
      conferma.disabled = true; annulla.disabled = true;
      conferma.textContent = 'Invio in corso…';
      esegui({ tipo: tipo, ospiti: leggiOspiti() });
    });
    riga.appendChild(conferma);
    riga.appendChild(annulla);
    pannello.appendChild(riga);
    box.appendChild(pannello);
    conferma.focus();
  }

  var FATTO = {
    DISDICI: 'Disdetta registrata.',
    RIDUCI: 'Ospiti aggiornati.',
    NON_VENGO: 'Risposta registrata: non verrai.'
  };

  function esegui(azione) {
    invia(azione).then(function (r) {
      if (r.vista && r.vista.ok) mostra(r.vista);
      if (!r.ok) {
        if (r.vista && r.vista.ok) avviso(L.messaggioErrore(r.errore), true);
        else mostraErrore(r.errore);
        return;
      }
      var testo = FATTO[azione.tipo] ||
        (r.vista.stato === 'CONFERMATO' ? 'Presenza confermata.' : "Sei in lista d'attesa.");
      avviso(testo + " Ti abbiamo inviato un'email di riepilogo.");
    }).catch(function () {
      avviso(L.messaggioErrore('RETE'), true);
      mostraAzioni();
    });
  }

  // ---- dati finti per provare la pagina senza lo script ------------------------------
  var Mock = (function () {
    var evento = { titolo: 'Nessuno indietro: insieme accendiamo il futuro', data: 'domenica 20 dicembre 2026', orario: '11:00 – 12:15', luogo: 'Kaikan di Livorno' };
    var base = { ok: true, nome: 'Maria', maxOspiti: 5, evento: evento, iscrizioniAperte: true, linkForm: 'https://forms.gle/esempio', posizione: null, ospitiConfermati: 0, ospitiInCoda: 0, ospitiForse: 0 };
    var dati = {
      conf: { stato: 'CONFERMATO', ospitiConfermati: 2, azioni: ['DISDICI', 'RIDUCI'] },
      ospiti: { stato: 'CONFERMATO', ospitiConfermati: 1, ospitiInCoda: 2, posizione: 4, azioni: ['DISDICI', 'RIDUCI'] },
      coda: { stato: 'IN_CODA', ospitiInCoda: 1, posizione: 3, azioni: ['DISDICI', 'RIDUCI'] },
      forse: { stato: 'FORSE', ospitiForse: 2, azioni: ['VENGO', 'NON_VENGO'] },
      canc: { stato: 'CANCELLATO', azioni: [] }
    };
    function v(t) { return dati[t] ? Object.assign({}, base, dati[t]) : { ok: false, errore: 'LINK_NON_VALIDO' }; }
    return {
      leggi: v,
      invia: function (c) {
        var d = dati[c.t];
        if (!d) return { ok: false, errore: 'LINK_NON_VALIDO' };
        if (c.tipo === 'DISDICI' || c.tipo === 'NON_VENGO') { d.stato = 'CANCELLATO'; d.azioni = []; d.ospitiConfermati = d.ospitiInCoda = d.ospitiForse = 0; }
        if (c.tipo === 'RIDUCI') { d.ospitiConfermati = Math.min(d.ospitiConfermati, c.ospiti); d.ospitiInCoda = c.ospiti - d.ospitiConfermati; if (d.stato === 'IN_CODA') { d.ospitiInCoda = c.ospiti; d.ospitiConfermati = 0; } if (!d.ospitiConfermati && !d.ospitiInCoda) d.azioni = ['DISDICI']; }
        if (c.tipo === 'VENGO') { d.stato = 'CONFERMATO'; d.ospitiConfermati = c.ospiti; d.ospitiForse = 0; d.azioni = c.ospiti ? ['DISDICI', 'RIDUCI'] : ['DISDICI']; }
        return { ok: true, vista: v(c.t) };
      }
    };
  })();

  // ---- avvio: solo lettura --------------------------------------------------------
  if (!token) { mostraErrore('LINK_NON_VALIDO'); return; }
  leggi().then(function (v) { if (v && v.ok) mostra(v); else mostraErrore(v && v.errore); })
    .catch(function () { mostraErrore('RETE'); });
})();
