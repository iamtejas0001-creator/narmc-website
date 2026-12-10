// Tap any photo to see it larger; arrow keys or the side buttons move through every photo on the page.
// Without JS (or <dialog>) the link simply opens the large photo.
(function () {
  var links = [].slice.call(document.querySelectorAll('a.photo'));
  if (!links.length || !window.HTMLDialogElement) return;
  var box = document.createElement('dialog');
  box.className = 'lightbox';
  box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button type="button" class="lb-prev" aria-label="Previous photo">‹</button>' +
    '<button type="button" class="lb-next" aria-label="Next photo">›</button>' +
    '<button type="button" class="lb-close" aria-label="Close">×</button>';
  document.body.appendChild(box);
  var img = box.querySelector('img'), cap = box.querySelector('figcaption'), at = 0;

  function show(i) {
    at = (i + links.length) % links.length;
    var a = links[at], thumb = a.querySelector('img');
    img.src = a.href;
    img.alt = thumb.alt;
    cap.textContent = thumb.alt + '  ·  ' + (at + 1) + ' / ' + links.length;
  }
  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) { e.preventDefault(); show(i); box.showModal(); });
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) {
      if (b.classList.contains('lb-close')) box.close();
      else show(at + (b.classList.contains('lb-next') ? 1 : -1));
    } else if (e.target === box) box.close(); // a tap on the dark backdrop
  });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') show(at + 1);
    if (e.key === 'ArrowLeft') show(at - 1);
  });
})();
