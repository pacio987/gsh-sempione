/**
 * Sito risultati GSH Sempione '82 - pannello per aggiungere risultati e atleti.
 * Va incollato nel Foglio (Estensioni > Apps Script) insieme al file Pannello.html.
 * Scrive nei tab "Risultati" e "Atleti" nel formato che il sito si aspetta.
 */
var ID_FOGLIO = '1H2fopODH5SVjQ_ZWYcntCKm4uLsthJFCv6BrLMTn7h0';
var TAB_RIS = 'Risultati';
var TAB_ATL = 'Atleti';
var INTESTAZIONI_RIS = ['federazione', 'cognome', 'nome', 'data', 'data fine', 'evento', 'gara', 'prestazione', 'note', 'luogo'];
var INTESTAZIONI_ATL = ['cognome', 'nome', 'federazione', 'classi', 'anno di nascita', 'foto', 'stato', 'stagione'];
var FEDERAZIONI = ['FISPES', 'FISDIR'];
var ESITI = ['DNF', 'DQ', 'NM', 'DNS', 'NH'];
var GARE_BASE = ['50 m', '60 m', '80 m', '100 m', '100 m semifinale', '100 m finale', '150 m', '200 m',
  '200 m semifinale', '200 m finale', '300 m', '400 m', '400 m semifinale', '400 m finale', '800 m', '1500 m',
  '4x100 m', '4x100 universale', 'Staffetta 4x100 CP', 'Salto in lungo', 'Salto in lungo indoor', 'Peso',
  'Peso indoor', 'Disco', 'Giavellotto', 'Vortex', '50 m stile', '100 m stile'];
var NOTE_BASE = ['Record italiano', 'Miglior prestazione italiana', 'Campione italiano', 'Campionessa italiana',
  'Campione regionale', 'Oro', 'Argento', 'Bronzo', 'PB'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Sito risultati')
    .addItem('Aggiungi risultati o atleti…', 'apriPannello')
    .addToUi();
}

function apriPannello() {
  var t = HtmlService.createTemplateFromFile('Pannello');
  t.modo = 'dialog';
  var html = t.evaluate().setWidth(1000).setHeight(660);
  SpreadsheetApp.getUi().showModalDialog(html, 'Sito risultati GSH Sempione \'82');
}

/** Pagina web (pubblicata come app web): stessa interfaccia del pannello, adatta anche al telefono. */
function doGet() {
  var t = HtmlService.createTemplateFromFile('Pannello');
  t.modo = 'web';
  return t.evaluate()
    .setTitle('Sito risultati GSH Sempione \'82')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function foglio_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActive(); } catch (e) {}
  return ss || SpreadsheetApp.openById(ID_FOGLIO);
}

/* ---------- Lettura dei dati per il pannello ---------- */

function datiPannello() {
  var ss = foglio_();
  var tz = ss.getSpreadsheetTimeZone();
  var shA = ss.getSheetByName(TAB_ATL), shR = ss.getSheetByName(TAB_RIS);
  if (!shA || !shR) throw new Error('Mancano i tab "Risultati" o "Atleti": non rinominarli.');

  var atleti = [];
  var nA = ultimaRiga_(shA, 1);
  if (nA >= 2) {
    shA.getRange(2, 1, nA - 1, 8).getValues().forEach(function (r) {
      var cog = pulisci_(r[0]), nome = pulisci_(r[1]);
      if (!cog) return;
      var f = String(r[2]).toUpperCase(), feds = [];
      FEDERAZIONI.forEach(function (x) { if (f.indexOf(x) >= 0) feds.push(x); });
      atleti.push({ cognome: cog, nome: nome, feds: feds, fedTesto: pulisci_(r[2]), classi: pulisci_(r[3]),
        attivo: !/^archiv/i.test(pulisci_(r[6])), stagione: pulisci_(r[7]) });
    });
  }
  atleti.sort(function (a, b) { return (a.cognome + ' ' + a.nome).localeCompare(b.cognome + ' ' + b.nome, 'it'); });

  var gare = GARE_BASE.slice(), eventi = [];
  var nR = ultimaRiga_(shR, 2);
  if (nR >= 2) {
    var righe = shR.getRange(2, 1, nR - 1, 10).getValues();
    var viste = {};
    righe.forEach(function (r) {
      var g = pulisci_(r[6]);
      if (g && gare.indexOf(g) < 0) gare.push(g);
    });
    for (var i = righe.length - 1; i >= 0 && eventi.length < 30; i--) {
      var ev = pulisci_(righe[i][5]);
      if (ev && !viste[ev.toLowerCase()]) { viste[ev.toLowerCase()] = 1; eventi.push({ nome: ev, luogo: pulisci_(righe[i][9]) }); }
    }
  }
  return { atleti: atleti, gare: gare, eventi: eventi, note: NOTE_BASE, esiti: ESITI, fed: FEDERAZIONI };
}

/* ---------- Aggiunta dei risultati ---------- */

function aggiungiRisultati(p) {
  var lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try { return aggiungiRisultati_(p); } finally { lock.releaseLock(); }
}

function aggiungiRisultati_(p) {
  var ss = foglio_();
  var tz = ss.getSpreadsheetTimeZone();
  var sh = ss.getSheetByName(TAB_RIS);
  if (!sh) return { ok: false, errori: ['Manca il tab "Risultati".'] };
  var err = controllaIntestazioni_(sh, INTESTAZIONI_RIS, 'Risultati');
  if (err) return { ok: false, errori: [err] };

  var errori = [];
  var evento = pulisci_(p.evento), luogo = maiuscole_(pulisci_(p.luogo));
  if (!evento) errori.push('Scrivi il nome dell\'evento.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.data || '')) errori.push('Scegli la data.');
  if (p.dataFine && !/^\d{4}-\d{2}-\d{2}$/.test(p.dataFine)) errori.push('La data fine non è valida.');
  if (p.data && p.dataFine && p.dataFine <= p.data) errori.push('La data fine deve essere dopo la data di inizio (altrimenti lasciala vuota).');
  if (!p.righe || !p.righe.length) errori.push('Aggiungi almeno un risultato.');

  var elenco = datiPannello().atleti;
  var nuove = [];
  (p.righe || []).forEach(function (r, i) {
    var n = 'Riga ' + (i + 1) + ': ';
    var at = trovaAtleta_(elenco, r.cognome, r.nome);
    if (!at) { errori.push(n + 'scegli un atleta dall\'elenco.'); return; }
    if (!at.attivo) { errori.push(n + at.cognome + ' è archiviato: riattivalo dalla scheda "Stagione" prima di aggiungere risultati.'); return; }
    var fed = String(r.fed || '').toUpperCase();
    if (FEDERAZIONI.indexOf(fed) < 0) { errori.push(n + 'scegli la federazione.'); return; }
    if (at.feds.length && at.feds.indexOf(fed) < 0) { errori.push(n + at.cognome + ' non risulta in ' + fed + '.'); return; }
    var gara = pulisci_(r.gara);
    if (!gara) { errori.push(n + 'scegli o scrivi la gara.'); return; }
    var pr = costruisciPrestazione_(r);
    if (pr.errore) { errori.push(n + pr.errore); return; }
    var note = (r.note || []).map(pulisci_).filter(Boolean).join(', ');
    nuove.push({ fed: fed, cognome: at.cognome, nome: at.nome, gara: gara, prest: pr.valore, note: note, n: i + 1 });
  });
  if (errori.length) return { ok: false, errori: errori };

  var ultima = ultimaRiga_(sh, 2);
  var esistenti = {};
  if (ultima >= 2) {
    sh.getRange(2, 1, ultima - 1, 9).getValues().forEach(function (r) {
      var d = r[3] instanceof Date ? Utilities.formatDate(r[3], tz, 'yyyy-MM-dd') : '';
      esistenti[chiave_(r[1], r[2], d, r[5], r[6])] = 1;
    });
  }
  var scrivere = [], doppioni = [];
  var dInizio = Utilities.parseDate(p.data + ' 12:00', tz, 'yyyy-MM-dd HH:mm');
  var dFine = p.dataFine ? Utilities.parseDate(p.dataFine + ' 12:00', tz, 'yyyy-MM-dd HH:mm') : '';
  nuove.forEach(function (r) {
    var k = chiave_(r.cognome, r.nome, p.data, evento, r.gara);
    if (esistenti[k]) { doppioni.push(r.cognome + ' ' + r.nome + ', ' + r.gara); return; }
    esistenti[k] = 1;
    scrivere.push([r.fed, r.cognome, r.nome, dInizio, dFine, evento, r.gara, r.prest, r.note, luogo]);
  });
  if (scrivere.length) {
    var inizio = ultima + 1, fine = inizio + scrivere.length - 1;
    if (fine > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), fine - sh.getMaxRows());
    sh.getRange(inizio, 4, scrivere.length, 2).setNumberFormat('dd/mm/yyyy');
    sh.getRange(inizio, 8, scrivere.length, 3).setNumberFormat('@');
    sh.getRange(inizio, 1, scrivere.length, 10).setValues(scrivere);
  }
  return { ok: true, scritte: scrivere.length, doppioni: doppioni };
}

/** Costruisce il testo della prestazione nel formato letto dal sito. Funzione pura. */
function costruisciPrestazione_(r) {
  if (r.tipo === 'esito') {
    var e = String(r.esito || '').toUpperCase();
    return ESITI.indexOf(e) >= 0 ? { valore: e } : { errore: 'scegli l\'esito.' };
  }
  if (r.tipo === 'misura') {
    var t = String(r.metri === undefined ? '' : r.metri).trim().replace(',', '.');
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(t) || parseFloat(t) <= 0) return { errore: 'la misura va scritta in metri, per esempio 6,93.' };
    return { valore: parseFloat(t).toFixed(2).replace('.', ',') };
  }
  if (r.tipo === 'tempo') {
    var min = String(r.min === undefined ? '' : r.min).trim();
    var sec = String(r.sec === undefined ? '' : r.sec).trim();
    var cent = String(r.cent === undefined ? '' : r.cent).trim();
    if (!/^\d{1,2}$/.test(sec) || parseInt(sec, 10) > 59) return { errore: 'i secondi devono essere tra 0 e 59.' };
    if (min !== '' && (!/^\d{1,2}$/.test(min) || parseInt(min, 10) > 59)) return { errore: 'i minuti devono essere tra 0 e 59.' };
    if (!/^\d{1,2}$/.test(cent)) return { errore: 'scrivi i decimi o i centesimi, per esempio 37 per 12"37.' };
    var s = parseInt(sec, 10);
    if (min !== '' && parseInt(min, 10) > 0) {
      return { valore: parseInt(min, 10) + "'" + (s < 10 ? '0' : '') + s + '"' + cent };
    }
    return { valore: s + '"' + cent };
  }
  return { errore: 'scegli il tipo di prestazione.' };
}

/* ---------- Aggiunta di un atleta ---------- */

function aggiungiAtleta(p) {
  var lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try { return aggiungiAtleta_(p); } finally { lock.releaseLock(); }
}

function aggiungiAtleta_(p) {
  var ss = foglio_();
  var sh = ss.getSheetByName(TAB_ATL);
  if (!sh) return { ok: false, errori: ['Manca il tab "Atleti".'] };
  var err = controllaIntestazioni_(sh, INTESTAZIONI_ATL, 'Atleti');
  if (err) return { ok: false, errori: [err] };

  var errori = [];
  var cognome = maiuscole_(pulisci_(p.cognome)), nome = maiuscole_(pulisci_(p.nome));
  if (!cognome) errori.push('Scrivi il cognome.');
  if (!nome) errori.push('Scrivi il nome.');
  var fed = String(p.fed || '');
  if (['FISPES', 'FISDIR', 'FISDIR + FISPES'].indexOf(fed) < 0) errori.push('Scegli la federazione.');
  var cl = normalizzaClassi_(p.classi);
  if (cl.errore) errori.push(cl.errore);
  var anno = String(p.anno || '').trim();
  if (anno && (!/^\d{4}$/.test(anno) || +anno < 1930 || +anno > new Date().getFullYear())) errori.push('L\'anno di nascita non è valido.');
  if (errori.length) return { ok: false, errori: errori };

  var ultima = ultimaRiga_(sh, 1);
  if (ultima >= 2) {
    var presenti = sh.getRange(2, 1, ultima - 1, 2).getValues();
    for (var i = 0; i < presenti.length; i++) {
      if (pulisci_(presenti[i][0]).toLowerCase() === cognome.toLowerCase() && pulisci_(presenti[i][1]).toLowerCase() === nome.toLowerCase()) {
        return { ok: false, errori: [cognome + ' ' + nome + ' è già nel tab "Atleti". Se non compare sul sito, riattivalo dalla scheda "Stagione".'] };
      }
    }
  }
  var riga = ultima + 1;
  if (riga > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
  sh.getRange(riga, 1, 1, 4).setNumberFormat('@');
  var stagione = /^20\d{2}$/.test(String(p.stagione || '')) ? +p.stagione : new Date().getFullYear();
  sh.getRange(riga, 1, 1, 8).setValues([[cognome, nome, fed, cl.valore, anno ? +anno : '', '', 'Attivo', stagione]]);
  return { ok: true };
}

/* ---------- Conferma della stagione: chi resta in squadra, chi esce ---------- */

function aggiornaStagione(p) {
  var lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try { return aggiornaStagione_(p); } finally { lock.releaseLock(); }
}

function aggiornaStagione_(p) {
  var ss = foglio_();
  var sh = ss.getSheetByName(TAB_ATL);
  if (!sh) return { ok: false, errori: ['Manca il tab "Atleti".'] };
  var err = controllaIntestazioni_(sh, INTESTAZIONI_ATL, 'Atleti');
  if (err) return { ok: false, errori: [err] };
  var stagione = String(p.stagione || '').trim();
  if (!/^20\d{2}$/.test(stagione)) return { ok: false, errori: ['Scrivi la stagione con quattro cifre, per esempio 2027.'] };
  var scelte = {};
  (p.atleti || []).forEach(function (a) { scelte[chiave_(a.cognome, a.nome, '', '', '')] = !!a.attivo; });
  var attivi = 0;
  Object.keys(scelte).forEach(function (k) { if (scelte[k]) attivi++; });
  if (!attivi) return { ok: false, errori: ['Nessun atleta è in squadra: controlla di aver spuntato chi continua.'] };

  var n = ultimaRiga_(sh, 1);
  if (n < 2) return { ok: false, errori: ['Il tab "Atleti" è vuoto.'] };
  var blocco = sh.getRange(2, 1, n - 1, 8).getValues();
  var conferme = 0, archiviati = [], riattivati = [];
  var nuovi = blocco.map(function (r) {
    var cog = pulisci_(r[0]), nome = pulisci_(r[1]);
    var k = chiave_(cog, nome, '', '', '');
    if (!cog || !(k in scelte)) return [r[6], r[7]];
    var eraAttivo = !/^archiv/i.test(pulisci_(r[6]));
    if (scelte[k]) {
      if (!eraAttivo) riattivati.push(cog + ' ' + nome);
      conferme++;
      return ['Attivo', +stagione];
    }
    if (eraAttivo) archiviati.push(cog + ' ' + nome);
    return ['Archiviato', r[7]];
  });
  sh.getRange(2, 7, nuovi.length, 2).setValues(nuovi);
  return { ok: true, confermati: conferme, archiviati: archiviati, riattivati: riattivati };
}

/** Classi come "T47" o "F11, T11". Funzione pura. */
function normalizzaClassi_(testo) {
  var t = String(testo || '').toUpperCase().split(/[,;\s]+/).filter(Boolean);
  for (var i = 0; i < t.length; i++) {
    if (!/^[A-Z]{1,2}\d{1,3}$/.test(t[i])) return { errore: 'La classe "' + t[i] + '" non è valida: scrivi per esempio T47 oppure F11, T11.' };
  }
  return { valore: t.join(', ') };
}

/* ---------- Utilità ---------- */

/** Se il testo è tutto minuscolo o tutto maiuscolo, mette la maiuscola iniziale a ogni parola. Funzione pura. */
function maiuscole_(s) {
  if (s !== s.toLowerCase() && s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|[\s'\-])([a-zà-ÿ])/g, function (m, sep, c) { return sep + c.toUpperCase(); });
}

function pulisci_(s) { return String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim(); }

function chiave_(cognome, nome, dataIso, evento, gara) {
  return [cognome, nome, dataIso, evento, gara].map(function (x) { return pulisci_(x).toLowerCase(); }).join('|');
}

function trovaAtleta_(elenco, cognome, nome) {
  var c = pulisci_(cognome).toLowerCase(), n = pulisci_(nome).toLowerCase();
  for (var i = 0; i < elenco.length; i++) {
    if (elenco[i].cognome.toLowerCase() === c && elenco[i].nome.toLowerCase() === n) return elenco[i];
  }
  return null;
}

function ultimaRiga_(sh, col) {
  var v = sh.getRange(1, col, sh.getMaxRows(), 1).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (String(v[i][0]).trim() !== '') return i + 1;
  return 1;
}

function controllaIntestazioni_(sh, attese, nomeTab) {
  var h = sh.getRange(1, 1, 1, attese.length).getValues()[0];
  for (var i = 0; i < attese.length; i++) {
    var letta = String(h[i]).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (letta.indexOf(attese[i]) !== 0) {
      return 'Nel tab "' + nomeTab + '" la colonna ' + (i + 1) + ' dovrebbe chiamarsi "' + attese[i] + '". Qualcuno ha cambiato le intestazioni: ripristinale prima di continuare.';
    }
  }
  return '';
}
