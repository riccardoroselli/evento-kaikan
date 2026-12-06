/* Logica di presentazione della pagina personale (pura, testata in Node). */
(function (root) {
  function ospiti(n) { return n === 1 ? '1 ospite' : n + ' ospiti'; }

  function testoStato(v) {
    if (v.stato === 'CONFERMATO') {
      var s = 'Sei confermato' + (v.ospitiConfermati ? ' con ' + ospiti(v.ospitiConfermati) : '') + '.';
      if (v.ospitiInCoda) s += ' Altri ' + ospiti(v.ospitiInCoda) + " sono in lista d'attesa (posizione " + v.posizione + ').';
      return s;
    }
    if (v.stato === 'IN_CODA') {
      var posti = 1 + v.ospitiInCoda;
      return "Sei in lista d'attesa, posizione " + v.posizione + ', per ' + posti + (posti === 1 ? ' posto.' : ' posti.');
    }
    if (v.stato === 'FORSE') {
      return 'Hai risposto «Forse»' + (v.ospitiForse ? ' con ' + ospiti(v.ospitiForse) : '') + '. Non occupi ancora un posto.';
    }
    return 'La tua iscrizione è cancellata.';
  }

  function intervallo(da, a) { var r = []; for (var i = da; i <= a; i++) r.push(i); return r; }

  function opzioniOspiti(v, azione) {
    if (azione === 'VENGO') return intervallo(0, v.maxOspiti);
    return intervallo(0, v.ospitiConfermati + v.ospitiInCoda - 1);
  }

  function lanterna(stato) {
    if (stato === 'CONFERMATO') return 'accesa';
    if (stato === 'IN_CODA' || stato === 'FORSE') return 'tremola';
    return 'spenta';
  }

  var ERRORI = {
    LINK_NON_VALIDO: "Questo link non è valido. Usa il link che trovi nell'email di conferma, oppure rispondi a quell'email per ricevere aiuto.",
    AZIONE_NON_DISPONIBILE: 'Questa operazione non è più disponibile. Qui sotto trovi la tua situazione aggiornata.',
    OSPITI_NON_VALIDI: 'Il numero di ospiti scelto non è valido. Scegline uno dalla lista.'
  };
  function messaggioErrore(codice) {
    return ERRORI[codice] || 'Non riusciamo a contattare il sistema delle iscrizioni. Riprova tra qualche minuto.';
  }

  var api = { testoStato: testoStato, opzioniOspiti: opzioniOspiti, lanterna: lanterna, messaggioErrore: messaggioErrore };
  if (typeof module !== 'undefined') module.exports = api; else root.KaikanLogic = api;
})(this);
