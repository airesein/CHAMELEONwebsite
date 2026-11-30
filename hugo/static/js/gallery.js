document.addEventListener('DOMContentLoaded', () => {
  // Initialize every multi-photo gallery container (cards & single work detail view)
  const galleries = document.querySelectorAll('[data-gallery]');

  galleries.forEach((gallery) => {
    const mainImg = gallery.querySelector('[data-main-img]');
    const counter = gallery.querySelector('[data-counter]');
    const captionEl = gallery.querySelector('[data-caption]');
    const prevBtn = gallery.querySelector('[data-prev]');
    const nextBtn = gallery.querySelector('[data-next]');
    const thumbBtns = Array.from(gallery.querySelectorAll('[data-thumb-index]'));

    if (!mainImg || thumbBtns.length === 0) return;

    let currentIndex = 0;
    const total = thumbBtns.length;

    const updateSlide = (nextIdx) => {
      currentIndex = (nextIdx + total) % total;
      const targetThumb = thumbBtns[currentIndex];
      const src = targetThumb.getAttribute('data-src');
      const caption = targetThumb.getAttribute('data-caption-text') || '';

      if (src) {
        mainImg.setAttribute('src', src);
      }
      if (counter) {
        counter.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      }
      if (captionEl) {
        captionEl.textContent = caption;
      }

      thumbBtns.forEach((btn, idx) => {
        btn.classList.toggle('is-active', idx === currentIndex);
        btn.setAttribute('aria-selected', idx === currentIndex ? 'true' : 'false');
      });
    };

    thumbBtns.forEach((btn, idx) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        updateSlide(idx);
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        updateSlide(currentIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        updateSlide(currentIndex + 1);
      });
    }

    // Keyboard navigation on detail page
    if (gallery.hasAttribute('data-keyboard-nav')) {
      window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') updateSlide(currentIndex - 1);
        if (e.key === 'ArrowRight') updateSlide(currentIndex + 1);
      });
    }
  });

  // Fullscreen Lightbox for Detail Stage
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');

  if (lightbox && lightboxImg && lightboxClose) {
    document.querySelectorAll('[data-open-lightbox]').forEach((el) => {
      el.addEventListener('click', () => {
        const src = el.getAttribute('src');
        const cap = document.querySelector('[data-caption]')?.textContent || el.getAttribute('alt') || '';
        if (src) {
          lightboxImg.setAttribute('src', src);
          if (lightboxCaption) lightboxCaption.textContent = cap;
          lightbox.classList.add('is-open');
        }
      });
    });

    const closeLightbox = () => lightbox.classList.remove('is-open');
    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  }
});
