// Tema antes de pintar: preferencia guardada o la del sistema (evita el destello)
(function () {
  var t = null; try { t = localStorage.getItem('tema'); } catch (e) {}
  document.documentElement.dataset.theme = t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', document.documentElement.dataset.theme === 'dark' ? '#000000' : '#f2f2f7');
})();
