/* Anonieme bezoekersteller van GripLab, zonder cookies. Stuurt naar de GripLab Cockpit.
   Telt per paginaweergave de pagina, de herkomst (verwijzende site of utm-tags)
   en of het een aanvraag is (/bedankt/). Een willekeurig nummer in sessionStorage
   houdt een bezoek bij elkaar zolang het tabblad openstaat; daarna is het weg.
   Niet meten op dit toestel: open eenmalig deze site met ?niet-tellen=1
   (weer aanzetten met ?wel-tellen=1). */
(function () {
  'use strict';
  try {
    if (navigator.webdriver) return;
    var q = new URLSearchParams(location.search);
    try {
      if (q.get('niet-tellen') === '1') localStorage.setItem('gc-niet-tellen', '1');
      if (q.get('wel-tellen') === '1') localStorage.removeItem('gc-niet-tellen');
      if (localStorage.getItem('gc-niet-tellen') === '1') return;
    } catch (e) {}

    var EIND = 'https://griplabcockpit.netlify.app/.netlify/functions/teller';
    var opslag = null;
    try { opslag = window.sessionStorage; } catch (e) {}
    var bezoek = null;
    try { bezoek = JSON.parse((opslag && opslag.getItem('gc-bezoek')) || 'null'); } catch (e) {}
    var start = false;
    if (!bezoek) {
      start = true;
      var ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      if (ref === location.hostname) ref = '';
      var id = '';
      for (var i = 0; i < 4; i++) id += Math.random().toString(36).slice(2, 8);
      bezoek = {
        id: id,
        herkomst: ref,
        bron: q.get('utm_source') || (q.get('gclid') ? 'google' : '') || (q.get('fbclid') ? 'facebook' : ''),
        medium: q.get('utm_medium') || (q.get('gclid') ? 'cpc' : ''),
        campagne: q.get('utm_campaign') || '',
        inhoud: q.get('utm_content') || ''
      };
      try { opslag && opslag.setItem('gc-bezoek', JSON.stringify(bezoek)); } catch (e) {}
    }

    var aanvraag = location.pathname.indexOf('/bedankt') === 0;
    if (aanvraag) {
      try {
        if (opslag && opslag.getItem('gc-aanvraag-geteld')) return;
        opslag && opslag.setItem('gc-aanvraag-geteld', '1');
      } catch (e) {}
    }

    var data = JSON.stringify({
      site: location.hostname.replace(/^www\./, ''),
      pad: location.pathname,
      soort: aanvraag ? 'aanvraag' : 'weergave',
      start: start,
      sessie: bezoek.id,
      herkomst: bezoek.herkomst,
      bron: bezoek.bron,
      medium: bezoek.medium,
      campagne: bezoek.campagne,
      inhoud: bezoek.inhoud
    });
    if (navigator.sendBeacon) navigator.sendBeacon(EIND, new Blob([data], { type: 'text/plain' }));
    else fetch(EIND, { method: 'POST', body: data, keepalive: true, mode: 'no-cors' });
  } catch (e) {}
})();
