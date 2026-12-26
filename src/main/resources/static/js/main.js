'use strict';
(async function start() {
  try { await products(); } catch (e) { /* the home page shows its own message if the API is down */ }
  renderHeader();
  renderFooter();
  window.addEventListener('hashchange', route);
  route();
})();
