/* HGWS – korai hibafigyelő a játékok és eszközök oldalaihoz (a <head> elején töltődik be). Amíg a főoldal hibagyűjtője
   (js/hibagyujto.js) rá nem akaszkodik az ablakra, a hibákat itt gyűjtjük, hogy a betöltéskori hibák se vesszenek el. */
(function (w) {
  var b = w.__hgHibak = [];
  w.addEventListener('error', function (e) { if (w.__hgFigyelt || (e.target && e.target !== w && e.target.tagName)) return; if (b.length < 20) b.push({ t: 'e', e: e }); }, true);
  w.addEventListener('unhandledrejection', function (e) { if (!w.__hgFigyelt && b.length < 20) b.push({ t: 'p', e: e }); });
})(window);
