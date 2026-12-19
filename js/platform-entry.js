// The existing vocabulary app owns /index.html, installed launches and deep links.
(function () {
  if (location.pathname !== '/' || location.hash || location.search || !navigator.onLine ||
      navigator.standalone || matchMedia('(display-mode: standalone)').matches) return;
  location.replace('/hub/');
})();
