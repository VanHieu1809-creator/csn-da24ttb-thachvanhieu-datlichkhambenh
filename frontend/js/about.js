document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('mainNav');
  const menuToggle = document.querySelector('.about-page .mobile-toggle');
  const lightbox = document.getElementById('aboutLightbox');
  const lightboxImage = lightbox?.querySelector('.about-lightbox-image');
  const lightboxCaption = lightbox?.querySelector('.about-lightbox-caption');
  const lightboxClose = lightbox?.querySelector('.about-lightbox-close');
  const lightboxCount = lightbox?.querySelector('.about-lightbox-count');
  const lightboxThumbnails = lightbox?.querySelector('.about-lightbox-thumbnails');
  const galleryItems = Array.from(document.querySelectorAll('.about-gallery-item'));
  const lightboxPrevious = lightbox?.querySelector('.about-lightbox-prev');
  const lightboxNext = lightbox?.querySelector('.about-lightbox-next');
  const faqItems = Array.from(document.querySelectorAll('.about-faq-item'));
  let activeImageIndex = 0;
  let previouslyFocusedElement = null;

  const initialHashTarget = document.getElementById(window.location.hash.slice(1));
  if (initialHashTarget) {
    window.setTimeout(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      initialHashTarget.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }, 80);
  }

  menuToggle?.addEventListener('click', () => {
    const isOpen = nav?.classList.toggle('show') || false;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Đóng menu' : 'Mở menu');
  });

  nav?.addEventListener('click', event => {
    if (event.target.closest('a')) {
      nav.classList.remove('show');
      menuToggle?.setAttribute('aria-expanded', 'false');
      menuToggle?.setAttribute('aria-label', 'Mở menu');
    }
  });

  document.addEventListener('click', event => {
    if (!nav?.classList.contains('show') || !(event.target instanceof Element)) return;
    if (nav.contains(event.target) || menuToggle?.contains(event.target)) return;
    nav.classList.remove('show');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'Mở menu');
  });

  faqItems.forEach(item => {
    const question = item.querySelector('.about-faq-question');
    const answer = item.querySelector('.about-faq-answer');
    question?.addEventListener('click', () => {
      const shouldOpen = question.getAttribute('aria-expanded') !== 'true';
      faqItems.forEach(faqItem => {
        const faqQuestion = faqItem.querySelector('.about-faq-question');
        const faqAnswer = faqItem.querySelector('.about-faq-answer');
        const isOpen = faqItem === item && shouldOpen;
        faqItem.classList.toggle('is-open', isOpen);
        faqQuestion?.setAttribute('aria-expanded', String(isOpen));
        faqAnswer?.setAttribute('aria-hidden', String(!isOpen));
      });
    });
  });

  const showImage = index => {
    if (!lightboxImage || !lightboxCaption || !lightboxCount || !lightboxThumbnails || galleryItems.length === 0) return;
    activeImageIndex = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[activeImageIndex];
    const image = item.querySelector('img');
    const caption = item.querySelector('figcaption');
    if (!image || !caption) return;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = caption.textContent || '';
    lightboxCount.textContent = `${activeImageIndex + 1} / ${galleryItems.length}`;
    lightboxThumbnails.querySelectorAll('button').forEach((thumbnail, thumbnailIndex) => {
      const isActive = thumbnailIndex === activeImageIndex;
      thumbnail.classList.toggle('is-active', isActive);
      if (isActive) thumbnail.setAttribute('aria-current', 'true');
      else thumbnail.removeAttribute('aria-current');
    });
  };

  galleryItems.forEach((item, index) => {
    item.addEventListener('click', () => {
      if (!lightbox || !lightboxImage) return;
      previouslyFocusedElement = document.activeElement;
      showImage(index);
      lightbox.hidden = false;
      document.body.classList.add('about-lightbox-open');
      lightboxClose?.focus();
    });

    item.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      item.click();
    });

    const image = item.querySelector('img');
    const caption = item.querySelector('figcaption');
    if (!image || !caption || !lightboxThumbnails) return;
    const thumbnail = document.createElement('button');
    thumbnail.type = 'button';
    thumbnail.className = 'about-lightbox-thumbnail';
    thumbnail.setAttribute('aria-label', `Xem ảnh ${caption.textContent || ''}`);
    const thumbnailImage = document.createElement('img');
    thumbnailImage.src = image.src;
    thumbnailImage.alt = '';
    thumbnail.append(thumbnailImage);
    thumbnail.addEventListener('click', () => showImage(index));
    lightboxThumbnails.append(thumbnail);
  });

  const closeLightbox = () => {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove('about-lightbox-open');
    previouslyFocusedElement?.focus();
  };

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxPrevious?.addEventListener('click', () => showImage(activeImageIndex - 1));
  lightboxNext?.addEventListener('click', () => showImage(activeImageIndex + 1));
  lightbox?.addEventListener('click', event => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', event => {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      showImage(activeImageIndex - 1);
    } else if (event.key === 'ArrowRight') {
      showImage(activeImageIndex + 1);
    }
  });
});
