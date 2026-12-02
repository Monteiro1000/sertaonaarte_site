/* ==========================================================================
   GALLERY.JS — Filtros de Categoria + Lightbox Acessível com Teclado
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    // 1. Filtros genéricos (.filter-bar[data-filter-target])
    document.querySelectorAll('.filter-bar[data-filter-target]').forEach(function (bar) {
      var targetSelector = bar.getAttribute('data-filter-target');
      var container = document.querySelector(targetSelector);
      if (!container) return;

      var buttons = bar.querySelectorAll('.filter-pill[data-filter]');
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var filter = btn.getAttribute('data-filter');
          buttons.forEach(function (b) {
            b.setAttribute('aria-pressed', String(b === btn));
          });

          container.querySelectorAll('[data-category]').forEach(function (item) {
            var cat = item.getAttribute('data-category');
            var visible = filter === 'all' || cat === filter;
            item.hidden = !visible;
          });
        });
      });
    });

    // 2. Lightbox global para qualquer [data-lightbox-src]
    var triggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
    if (!triggers.length) return;

    var lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', 'Visualizador de imagem ampliada');
    lightbox.setAttribute('aria-hidden', 'true');
    lightbox.innerHTML =
      '<button type="button" class="lightbox__close" aria-label="Fechar visualizador">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
      '</button>' +
      '<button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="Imagem anterior">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
      '</button>' +
      '<figure class="lightbox__figure">' +
        '<img class="lightbox__img" src="" alt="">' +
        '<figcaption class="lightbox__caption"></figcaption>' +
      '</figure>' +
      '<button type="button" class="lightbox__nav lightbox__nav--next" aria-label="Próxima imagem">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '</button>';

    document.body.appendChild(lightbox);

    var imgEl = lightbox.querySelector('.lightbox__img');
    var capEl = lightbox.querySelector('.lightbox__caption');
    var closeBtn = lightbox.querySelector('.lightbox__close');
    var prevBtn = lightbox.querySelector('.lightbox__nav--prev');
    var nextBtn = lightbox.querySelector('.lightbox__nav--next');

    var activeList = [];
    var currentIndex = 0;
    var lastFocused = null;

    function getVisibleGroup(groupName) {
      return Array.from(document.querySelectorAll('[data-lightbox-src]')).filter(function (el) {
        var sameGroup = (el.getAttribute('data-lightbox-group') || 'default') === groupName;
        var parentCard = el.closest('[data-category]');
        return sameGroup && (!parentCard || !parentCard.hidden);
      });
    }

    function renderSlide() {
      var item = activeList[currentIndex];
      if (!item) return;
      imgEl.src = item.getAttribute('data-lightbox-src');
      imgEl.alt = item.getAttribute('data-lightbox-alt') || '';
      var caption = item.getAttribute('data-lightbox-caption') || imgEl.alt;
      capEl.textContent = caption + ' (' + (currentIndex + 1) + ' / ' + activeList.length + ')';
      var showNav = activeList.length > 1;
      prevBtn.hidden = !showNav;
      nextBtn.hidden = !showNav;
    }

    function openLightbox(trigger) {
      var group = trigger.getAttribute('data-lightbox-group') || 'default';
      activeList = getVisibleGroup(group);
      currentIndex = Math.max(0, activeList.indexOf(trigger));
      lastFocused = document.activeElement;
      renderSlide();
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      imgEl.src = '';
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    function step(delta) {
      if (activeList.length < 2) return;
      currentIndex = (currentIndex + delta + activeList.length) % activeList.length;
      renderSlide();
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        openLightbox(trigger);
      });
    });

    closeBtn.addEventListener('click', closeLightbox);
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  });
})();
