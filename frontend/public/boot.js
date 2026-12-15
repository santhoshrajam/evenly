// Runs before the first paint. A separate file because the server's security policy blocks inline scripts.
(function () {
  try { if (localStorage.getItem('evenly-theme-v2') === 'dark') document.documentElement.classList.add('dark'); } catch (e) { /* private mode */ }
  try { var l = localStorage.getItem('evenly-lang'); if (l) document.documentElement.lang = l; } catch (e) { /* private mode */ }
  // Load the app font without holding up the first paint
  var f = document.createElement('link');
  f.rel = 'stylesheet';
  f.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
  f.media = 'print';
  f.onload = function () { f.media = 'all'; };
  document.head.appendChild(f);
})();
