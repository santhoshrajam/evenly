// Runs before the first paint. A separate file because the server's security policy blocks inline scripts.
(function () {
  try { if (localStorage.getItem('evenly-theme-v2') === 'dark') document.documentElement.classList.add('dark'); } catch (e) { /* private mode */ }
  try { var l = localStorage.getItem('evenly-lang'); if (l) document.documentElement.lang = l; } catch (e) { /* private mode */ }
  // One short line under the logo, different each time the app opens
  var Q = {
    en: ['Good friends, clear bills.', 'Split the bill, not the friendship.', 'You enjoy. We remind.', 'Eat together. Pay evenly.', 'Small dues, big friendships.'],
    ta: ['நல்ல நண்பர்கள், தெளிவான கணக்கு.', 'பில்லைப் பிரிப்போம், நட்பை அல்ல.', 'நீங்கள் மகிழுங்கள். நாங்கள் நினைவூட்டுகிறோம்.'],
    hi: ['अच्छे दोस्त, साफ़ हिसाब।', 'बिल बाँटें, दोस्ती नहीं।', 'आप मज़े करें। याद हम दिलाएँगे।']
  };
  window.evenlyQuote = function () {
    var list = Q[document.documentElement.lang] || Q.en;
    return list[Math.floor(Math.random() * list.length)];
  };
  document.addEventListener('DOMContentLoaded', function () {
    var p = document.querySelector('#boot p');
    if (p) p.textContent = window.evenlyQuote();
  });
  // Load the app font without holding up the first paint
  var f = document.createElement('link');
  f.rel = 'stylesheet';
  f.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
  f.media = 'print';
  f.onload = function () { f.media = 'all'; };
  document.head.appendChild(f);
})();
