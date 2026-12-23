// Full-screen lightbox for portfolio tiles. Progressive enhancement: without JS, tiles still link to the image.
(function () {
  var tiles = document.querySelectorAll('[data-lightbox]');
  if (!tiles.length) return;
  var box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Image viewer');
  box.innerHTML = '<button class="lightbox-close" type="button">Close ✕</button><img alt=""><div class="lightbox-caption"></div>';
  document.body.appendChild(box);
  var img = box.querySelector('img');
  var cap = box.querySelector('.lightbox-caption');
  var closeBtn = box.querySelector('.lightbox-close');
  var lastFocus = null;

  function open(tile) {
    lastFocus = document.activeElement;
    img.src = tile.getAttribute('data-full') || tile.getAttribute('href');
    img.alt = tile.getAttribute('data-caption') || '';
    cap.textContent = tile.getAttribute('data-caption') || '';
    box.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function close() {
    box.classList.remove('is-open');
    img.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  tiles.forEach(function (tile) {
    tile.addEventListener('click', function (e) { e.preventDefault(); open(tile); });
  });
  closeBtn.addEventListener('click', close);
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('is-open')) close(); });
})();
