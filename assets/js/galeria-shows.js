/* ==========================================================================
   GALERIA-SHOWS.JS — Galeria Oficial dos Shows (Rock Sertão 25 Anos — Pós-Evento)
   - Leitura 100% dinâmica: fonte primária `codigo/galeria-api.php` com fallback
     automático para `assets/galeria-2026/manifest.js`.
   - Filtros automáticos por Dia (Dia 1 / Dia 2) e por pasta/banda.
   - Grid Masonry responsivo (mobile-first), fallback elegante para pastas vazias,
     Lightbox fullscreen com setas, teclado, swipe mobile, Download e Compartilhar,
     além de blocos CTA centralizados para o acervo completo no Google Drive.
   ========================================================================== */

/* ==========================================================================
   >>> LINK DO ACERVO COMPLETO NO GOOGLE DRIVE (EDITE APENAS ESTA LINHA) <<<
   Cole abaixo o link compartilhável da pasta do Google Drive com todas as
   fotos e vídeos dos dois dias de festival. Todos os botões do site usam
   automaticamente esta constante com target="_blank" e rel="noopener noreferrer".
   ========================================================================== */
const DRIVE_GALLERY_URL = 'INSERIR_LINK_DO_DRIVE_AQUI';

window.DRIVE_GALLERY_URL = DRIVE_GALLERY_URL;

(function () {
  'use strict';

  var PAGE_SIZE = 16;

  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
  var ICON_CAMERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  var ICON_BROKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';
  var ICON_DRIVE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6"/><path d="m9 14 3-3 3 3"/></svg>';
  var ICON_EXTERNAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
  var ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>';
  var ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>';
  var ICON_ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';

  /* ==================== HELPER: DRIVE CTA BANNER ==================== */
  function createDriveLink(label, classes) {
    var a = document.createElement('a');
    a.className = classes || 'btn btn--primary';
    a.href = DRIVE_GALLERY_URL;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('data-drive-cta', '');
    a.innerHTML = '<span>' + label + '</span> ' + ICON_EXTERNAL;
    return a;
  }

  function hydrateDriveBanner(el) {
    var variant = el.getAttribute('data-drive-banner') || 'top';
    var isBottom = variant === 'bottom';
    el.className = 'drive-cta ' + (isBottom ? 'drive-cta--bottom' : 'drive-cta--top');
    el.textContent = '';

    var content = document.createElement('div');
    content.className = 'drive-cta__content';

    var iconWrap = document.createElement('span');
    iconWrap.className = 'drive-cta__icon';
    iconWrap.innerHTML = ICON_DRIVE;
    content.appendChild(iconWrap);

    var textWrap = document.createElement('div');
    var eyebrow = document.createElement('p');
    eyebrow.className = 'drive-cta__eyebrow';
    eyebrow.textContent = isBottom
      ? 'Google Drive • Fotos dos Shows, do Público e Vídeos'
      : 'Acervo Completo • Fotos dos Shows e do Público';
    textWrap.appendChild(eyebrow);

    var title = document.createElement('h3');
    title.className = 'drive-cta__title';
    title.textContent = isBottom
      ? 'Quer ver todas as fotos dos shows e do público?'
      : 'Acervo Completo no Google Drive';
    textWrap.appendChild(title);

    var desc = document.createElement('p');
    desc.className = 'drive-cta__desc';
    desc.textContent = isBottom
      ? 'Acesse a pasta oficial no Google Drive para baixar em alta resolução todas as fotos das bandas, do público (sexta e sábado), bastidores e vídeos dos dois dias de festival.'
      : 'Aqui você confere os destaques de cada banda. Para baixar todas as fotos dos shows, do público (sexta e sábado) e vídeos originais, acesse a pasta oficial no Google Drive.';
    textWrap.appendChild(desc);

    content.appendChild(textWrap);
    el.appendChild(content);

    var actions = document.createElement('div');
    actions.className = 'drive-cta__actions';
    actions.appendChild(
      createDriveLink(
        isBottom ? 'Acessar Acervo Completo' : 'Ver todas as fotos no Drive',
        'btn btn--primary' + (isBottom ? '' : ' btn--sm')
      )
    );
    el.appendChild(actions);
  }

  function hydrateStandaloneDriveLinks() {
    document.querySelectorAll('a[data-drive-cta]').forEach(function (link) {
      link.href = DRIVE_GALLERY_URL;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
  }

  /* ==================== HELPER: INTERCALAÇÃO EDITORIAL ==================== */
  function interleaveByCategory(items) {
    var buckets = [];
    var bucketMap = Object.create(null);

    items.forEach(function (item) {
      if (!bucketMap[item.category]) {
        bucketMap[item.category] = [];
        buckets.push(bucketMap[item.category]);
      }
      bucketMap[item.category].push(item);
    });

    var result = [];
    var maxLen = 0;
    buckets.forEach(function (b) {
      if (b.length > maxLen) maxLen = b.length;
    });

    for (var i = 0; i < maxLen; i++) {
      for (var j = 0; j < buckets.length; j++) {
        if (buckets[j][i]) {
          result.push(buckets[j][i]);
        }
      }
    }
    return result;
  }

  /* ==================== LIGHTBOX FULLSCREEN (SWIPE + TECLADO + DOWNLOAD + SHARE) ==================== */
  var lightbox = null;
  var lbMediaWrap = null;
  var lbCaption = null;
  var lbCounter = null;
  var lbDownload = null;
  var lbShare = null;
  var lbClose = null;
  var lbPrev = null;
  var lbNext = null;
  var lbToast = null;
  var lbToastTimer = null;
  var lbItems = [];
  var lbIndex = 0;
  var lbBasePath = '';
  var lbLastFocus = null;
  var touchStartX = 0;
  var touchStartY = 0;

  function showLightboxToast(message) {
    if (!lbToast) return;
    lbToast.textContent = message;
    lbToast.classList.add('is-visible');
    if (lbToastTimer) window.clearTimeout(lbToastTimer);
    lbToastTimer = window.setTimeout(function () {
      lbToast.classList.remove('is-visible');
    }, 2400);
  }

  function buildPhotoShareUrl(item) {
    var base = window.location.origin + window.location.pathname;
    return base + '?foto=' + encodeURIComponent(item.id);
  }

  function buildDownloadFilename(item) {
    var extMatch = (item.src || '').match(/(\.[a-zA-Z0-9]+)$/);
    var ext = extMatch ? extMatch[1].toLowerCase() : '.jpg';
    return 'rock-sertao-25-anos-' + (item.id || 'foto') + ext;
  }

  function shareCurrentItem() {
    var item = lbItems[lbIndex];
    if (!item) return;

    var shareUrl = buildPhotoShareUrl(item);
    var shareTitle = item.title || 'Rock Sertão 25 Anos — Galeria Oficial';
    var shareText = 'Reviva o show de ' + (item.categoryLabel || 'Rock Sertão 25 Anos') + ' no Festival Rock Sertão 25 Anos!';

    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      }).catch(function () {
        // Usuário cancelou o menu nativo de compartilhamento
      });
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(function () {
        showLightboxToast('Link da foto copiado!');
      }).catch(function () {
        window.prompt('Copie o link desta foto:', shareUrl);
      });
    } else {
      window.prompt('Copie o link desta foto:', shareUrl);
    }
  }

  function ensureLightbox() {
    if (lightbox) return;

    lightbox = document.createElement('div');
    lightbox.className = 'shows-lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', 'Visualizador em tela cheia da Galeria Oficial');
    lightbox.setAttribute('aria-hidden', 'true');

    lightbox.innerHTML =
      '<div class="shows-lightbox__topbar">' +
        '<div class="shows-lightbox__counter" data-lb-counter></div>' +
        '<div class="shows-lightbox__top-actions">' +
          '<a class="shows-lightbox__action" data-lb-download download aria-label="Baixar foto atual">' +
            ICON_DOWNLOAD + '<span>Baixar</span>' +
          '</a>' +
          '<button type="button" class="shows-lightbox__action" data-lb-share aria-label="Compartilhar foto atual">' +
            ICON_SHARE + '<span>Compartilhar</span>' +
          '</button>' +
          '<button type="button" class="shows-lightbox__close" data-lb-close aria-label="Fechar visualizador">' +
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="shows-lightbox__nav shows-lightbox__nav--prev" data-lb-prev aria-label="Foto anterior">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
      '</button>' +
      '<figure class="shows-lightbox__stage">' +
        '<div class="shows-lightbox__media-wrap" data-lb-media></div>' +
        '<figcaption class="shows-lightbox__caption" data-lb-caption></figcaption>' +
      '</figure>' +
      '<button type="button" class="shows-lightbox__nav shows-lightbox__nav--next" data-lb-next aria-label="Próxima foto">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '</button>' +
      '<div class="shows-lightbox__toast" data-lb-toast role="status" aria-live="polite"></div>';

    document.body.appendChild(lightbox);

    lbMediaWrap = lightbox.querySelector('[data-lb-media]');
    lbCaption = lightbox.querySelector('[data-lb-caption]');
    lbCounter = lightbox.querySelector('[data-lb-counter]');
    lbDownload = lightbox.querySelector('[data-lb-download]');
    lbShare = lightbox.querySelector('[data-lb-share]');
    lbClose = lightbox.querySelector('[data-lb-close]');
    lbPrev = lightbox.querySelector('[data-lb-prev]');
    lbNext = lightbox.querySelector('[data-lb-next]');
    lbToast = lightbox.querySelector('[data-lb-toast]');

    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    lbNext.addEventListener('click', function () { stepLightbox(1); });
    lbShare.addEventListener('click', shareCurrentItem);

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    lightbox.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (!lightbox || !lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  function clearLightboxMedia() {
    if (!lbMediaWrap) return;
    var activeVideo = lbMediaWrap.querySelector('video');
    if (activeVideo) {
      activeVideo.pause();
      activeVideo.removeAttribute('src');
      activeVideo.load();
    }
    lbMediaWrap.textContent = '';
  }

  function renderLightboxSlide() {
    var item = lbItems[lbIndex];
    if (!item) return;

    clearLightboxMedia();

    var url = lbBasePath + item.src;
    if (item.type === 'video') {
      var video = document.createElement('video');
      video.className = 'shows-lightbox__video';
      video.src = url;
      video.controls = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.preload = 'metadata';
      video.autoplay = true;
      lbMediaWrap.appendChild(video);
    } else {
      var img = document.createElement('img');
      img.className = 'shows-lightbox__img';
      img.src = url;
      img.alt = item.title || item.categoryLabel || 'Registro oficial do Rock Sertão 25 Anos';
      img.decoding = 'async';
      lbMediaWrap.appendChild(img);
    }

    lbCounter.textContent = (lbIndex + 1) + ' / ' + lbItems.length;

    lbDownload.href = url;
    lbDownload.setAttribute('download', buildDownloadFilename(item));

    lbCaption.textContent = '';
    var pill = document.createElement('span');
    pill.className = 'shows-lightbox__pill';
    pill.textContent = item.categoryLabel || 'Rock Sertão 25 Anos';
    lbCaption.appendChild(pill);

    if (item.dayLabel) {
      var dayPill = document.createElement('span');
      dayPill.className = 'shows-lightbox__day-pill';
      dayPill.textContent = item.dayLabel;
      lbCaption.appendChild(dayPill);
    }

    var titleSpan = document.createElement('span');
    titleSpan.textContent = 'Edição Histórica 25 Anos • Nossa Senhora da Glória/SE';
    lbCaption.appendChild(titleSpan);

    var showNav = lbItems.length > 1;
    lbPrev.hidden = !showNav;
    lbNext.hidden = !showNav;
  }

  function openLightbox(items, index, basePath) {
    ensureLightbox();
    lbItems = items;
    lbIndex = Math.max(0, Math.min(index, items.length - 1));
    lbBasePath = basePath;
    lbLastFocus = document.activeElement;
    renderLightboxSlide();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    clearLightboxMedia();
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lbLastFocus && typeof lbLastFocus.focus === 'function') {
      lbLastFocus.focus();
    }
  }

  function stepLightbox(delta) {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + delta + lbItems.length) % lbItems.length;
    renderLightboxSlide();
  }

  /* ==================== COMPONENTE DE GALERIA OFICIAL ==================== */
  function createFallbackNode(label) {
    var box = document.createElement('div');
    box.className = 'shows-card__fallback';
    box.innerHTML = ICON_BROKEN;
    var span = document.createElement('span');
    span.textContent = label || 'Mídia indisponível';
    box.appendChild(span);
    return box;
  }

  function initShowsGallery(root) {
    var basePath = root.getAttribute('data-base-path') || '';
    var mode = root.getAttribute('data-mode') || 'full';
    var previewLimit = parseInt(root.getAttribute('data-limit') || '8', 10);
    var fullUrl = root.getAttribute('data-full-url') || '';

    var daysEl = root.querySelector('[data-shows-days]');
    var filtersEl = root.querySelector('[data-shows-filters]');
    var gridEl = root.querySelector('[data-shows-grid]');
    var statusEl = root.querySelector('[data-shows-status]');
    var moreWrapEl = root.querySelector('[data-shows-more]');

    root.querySelectorAll('[data-drive-banner]').forEach(hydrateDriveBanner);

    var state = {
      days: [],
      categories: [],
      items: [],
      activeDay: 'all',
      activeCategory: 'all',
      visibleCount: mode === 'preview' ? previewLimit : PAGE_SIZE,
    };

    function renderSkeleton() {
      if (!gridEl) return;
      gridEl.classList.remove('shows-masonry--empty');
      gridEl.textContent = '';
      var count = mode === 'preview' ? 8 : 12;
      for (var i = 0; i < count; i++) {
        var sk = document.createElement('div');
        sk.className = 'shows-skeleton';
        sk.setAttribute('aria-hidden', 'true');
        gridEl.appendChild(sk);
      }
    }

    function getVisibleCategories() {
      if (state.activeDay === 'all') return state.categories;
      return state.categories.filter(function (c) {
        return c.day === state.activeDay;
      });
    }

    function getFilteredItems() {
      var list = state.items.filter(function (item) {
        if (state.activeDay !== 'all' && item.day !== state.activeDay) return false;
        if (state.activeCategory !== 'all' && item.category !== state.activeCategory) return false;
        return true;
      });

      // Na aba "Todos", intercala as bandas para mostrar toda a diversidade do festival logo de início
      if (state.activeCategory === 'all') {
        return interleaveByCategory(list);
      }
      return list;
    }

    function createDayButton(slug, label, count) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shows-day-btn';
      btn.setAttribute('aria-pressed', String(state.activeDay === slug));

      var txt = document.createElement('span');
      txt.textContent = label;
      btn.appendChild(txt);

      var badge = document.createElement('span');
      badge.className = 'shows-day-btn__count';
      badge.textContent = String(count);
      btn.appendChild(badge);

      btn.addEventListener('click', function () {
        state.activeDay = slug;
        state.activeCategory = 'all';
        state.visibleCount = mode === 'preview' ? previewLimit : PAGE_SIZE;
        renderDays();
        renderFilters();
        renderGrid();
        updateStatus();
      });

      return btn;
    }

    function renderDays() {
      if (!daysEl) return;
      daysEl.textContent = '';

      var activeDays = state.days.filter(function (d) {
        return d.count > 0 || state.categories.some(function (c) { return c.day === d.slug; });
      });

      if (activeDays.length < 2) {
        daysEl.hidden = true;
        return;
      }

      daysEl.hidden = false;
      daysEl.appendChild(createDayButton('all', 'Todos os Dias', state.items.length));
      activeDays.forEach(function (d) {
        daysEl.appendChild(createDayButton(d.slug, d.label, d.count));
      });
    }

    function createFilterButton(slug, label, count) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shows-filter-btn' + (count === 0 && slug !== 'all' ? ' shows-filter-btn--empty' : '');
      btn.setAttribute('aria-pressed', String(state.activeCategory === slug));

      var txt = document.createElement('span');
      txt.textContent = label;
      btn.appendChild(txt);

      var badge = document.createElement('span');
      badge.className = 'shows-filter-btn__count';
      badge.textContent = String(count);
      btn.appendChild(badge);

      btn.addEventListener('click', function () {
        state.activeCategory = slug;
        state.visibleCount = mode === 'preview' ? previewLimit : PAGE_SIZE;
        renderFilters();
        renderGrid();
        updateStatus();
      });

      return btn;
    }

    function renderFilters() {
      if (!filtersEl) return;
      filtersEl.textContent = '';

      var cats = getVisibleCategories();
      var dayTotal = state.activeDay === 'all'
        ? state.items.length
        : state.items.filter(function (it) { return it.day === state.activeDay; }).length;

      filtersEl.appendChild(createFilterButton('all', 'Todos os Shows', dayTotal));

      cats.forEach(function (cat) {
        filtersEl.appendChild(createFilterButton(cat.slug, cat.label, cat.count));
      });
    }

    function renderEmptyState(categoryLabel) {
      gridEl.classList.add('shows-masonry--empty');

      var box = document.createElement('div');
      box.className = 'shows-empty';

      var icon = document.createElement('span');
      icon.className = 'shows-empty__icon';
      icon.innerHTML = ICON_CAMERA;
      box.appendChild(icon);

      var title = document.createElement('h3');
      title.className = 'shows-empty__title';
      title.textContent = categoryLabel
        ? 'Fotos de ' + categoryLabel + ' em curadoria'
        : 'Galeria oficial sendo organizada';
      box.appendChild(title);

      var text = document.createElement('p');
      text.className = 'shows-empty__text';
      text.textContent = categoryLabel
        ? 'Os destaques desta atração ainda estão sendo selecionados para a vitrine do site. Confira o acervo completo no Google Drive ou navegue pelos demais shows da edição.'
        : 'Os registros oficiais da edição de 25 anos estão disponíveis no acervo completo do Google Drive.';
      box.appendChild(text);

      var actions = document.createElement('div');
      actions.className = 'shows-empty__actions';
      actions.appendChild(createDriveLink('Abrir acervo no Google Drive', 'btn btn--primary btn--sm'));

      if (state.activeCategory !== 'all' && state.items.length > 0) {
        var backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'btn btn--secondary btn--sm';
        backBtn.textContent = 'Ver todas as fotos (' + state.items.length + ')';
        backBtn.addEventListener('click', function () {
          state.activeDay = 'all';
          state.activeCategory = 'all';
          state.visibleCount = mode === 'preview' ? previewLimit : PAGE_SIZE;
          renderDays();
          renderFilters();
          renderGrid();
          updateStatus();
        });
        actions.appendChild(backBtn);
      }

      box.appendChild(actions);
      gridEl.appendChild(box);
    }

    function renderGrid() {
      if (!gridEl) return;
      gridEl.textContent = '';

      var filtered = getFilteredItems();

      if (!filtered.length) {
        var catObj = state.categories.find(function (c) { return c.slug === state.activeCategory; });
        renderEmptyState(catObj ? catObj.label : '');
        renderMoreButton(0, 0);
        return;
      }

      gridEl.classList.remove('shows-masonry--empty');
      var slice = filtered.slice(0, state.visibleCount);

      slice.forEach(function (item, idx) {
        var figure = document.createElement('figure');
        figure.className = 'shows-card';

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'shows-card__trigger';
        btn.setAttribute(
          'aria-label',
          'Ampliar ' + (item.type === 'video' ? 'vídeo' : 'foto') + ' de ' + (item.categoryLabel || 'Rock Sertão 25 Anos')
        );

        var url = basePath + item.src;

        if (item.type === 'video') {
          var vid = document.createElement('video');
          vid.className = 'shows-card__media';
          vid.src = url + '#t=0.1';
          vid.muted = true;
          vid.playsInline = true;
          vid.setAttribute('playsinline', '');
          vid.preload = 'metadata';
          vid.addEventListener('error', function () {
            vid.remove();
            btn.insertBefore(createFallbackNode('Vídeo indisponível'), btn.firstChild);
          });
          btn.appendChild(vid);

          var playBadge = document.createElement('span');
          playBadge.className = 'shows-card__play';
          playBadge.innerHTML = ICON_PLAY;
          btn.appendChild(playBadge);
        } else {
          var img = document.createElement('img');
          img.className = 'shows-card__media';
          img.src = url;
          img.alt = item.title || item.categoryLabel || 'Registro oficial do Rock Sertão 25 Anos';
          img.loading = 'lazy';
          img.decoding = 'async';
          if (item.width && item.height) {
            img.width = item.width;
            img.height = item.height;
          }
          img.addEventListener('error', function () {
            img.remove();
            btn.insertBefore(createFallbackNode('Imagem indisponível'), btn.firstChild);
          });
          btn.appendChild(img);
        }

        var scrim = document.createElement('span');
        scrim.className = 'shows-card__scrim';
        scrim.setAttribute('aria-hidden', 'true');
        btn.appendChild(scrim);

        var badges = document.createElement('div');
        badges.className = 'shows-card__badges';

        var catTag = document.createElement('span');
        catTag.className = 'shows-card__tag';
        catTag.textContent = item.categoryLabel || 'Rock Sertão';
        badges.appendChild(catTag);

        if (item.dayLabel) {
          var dayTag = document.createElement('span');
          dayTag.className = 'shows-card__day';
          dayTag.textContent = item.day === 'dia-1' ? 'Dia 1' : 'Dia 2';
          badges.appendChild(dayTag);
        }
        btn.appendChild(badges);

        var footer = document.createElement('div');
        footer.className = 'shows-card__footer';

        var kindSpan = document.createElement('span');
        kindSpan.textContent = item.dayLabel || 'Edição 25 Anos';
        footer.appendChild(kindSpan);

        var zoomSpan = document.createElement('span');
        zoomSpan.className = 'shows-card__zoom';
        zoomSpan.innerHTML = ICON_ZOOM;
        footer.appendChild(zoomSpan);

        btn.appendChild(footer);

        btn.addEventListener('click', function () {
          openLightbox(filtered, idx, basePath);
        });

        figure.appendChild(btn);
        gridEl.appendChild(figure);
      });

      renderMoreButton(filtered.length, slice.length);
    }

    function renderMoreButton(totalFiltered, shown) {
      if (!moreWrapEl) return;
      moreWrapEl.textContent = '';

      if (mode === 'preview') {
        if (fullUrl) {
          var link = document.createElement('a');
          link.className = 'btn btn--primary';
          link.href = fullUrl;
          link.textContent = totalFiltered > shown
            ? 'Explorar galeria completa (' + totalFiltered + ' fotos)'
            : 'Abrir Galeria Oficial Completa';
          moreWrapEl.appendChild(link);
        }
        return;
      }

      var remaining = totalFiltered - shown;
      if (remaining > 0) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn--secondary';
        btn.textContent = 'Carregar mais fotos (restam ' + remaining + ')';
        btn.addEventListener('click', function () {
          state.visibleCount += PAGE_SIZE;
          renderGrid();
        });
        moreWrapEl.appendChild(btn);
      }
    }

    function updateStatus() {
      if (!statusEl) return;
      var filteredCount = getFilteredItems().length;
      var totalCount = state.items.length;
      if (state.activeCategory === 'all' && state.activeDay === 'all') {
        statusEl.textContent = totalCount + (totalCount === 1 ? ' registro oficial' : ' registros oficiais');
      } else {
        statusEl.textContent = filteredCount + ' de ' + totalCount + ' registros';
      }
    }

    function checkDeepLink() {
      try {
        var params = new URLSearchParams(window.location.search);
        var fotoId = params.get('foto');
        if (!fotoId || !state.items.length) return;
        var ordered = interleaveByCategory(state.items);
        var idx = ordered.findIndex(function (it) { return it.id === fotoId; });
        if (idx >= 0) {
          openLightbox(ordered, idx, basePath);
        }
      } catch (e) {
        // ignora em navegadores sem URLSearchParams
      }
    }

    function applyData(data) {
      state.days = Array.isArray(data.days) ? data.days : [];
      state.categories = Array.isArray(data.categories) ? data.categories : [];
      state.items = Array.isArray(data.items) ? data.items : [];

      renderDays();
      renderFilters();
      renderGrid();
      updateStatus();
      checkDeepLink();
    }

    function loadGallery() {
      var endpoint = basePath + 'codigo/galeria-api.php';

      fetch(endpoint, { cache: 'default' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          var ct = res.headers.get('content-type') || '';
          if (ct.indexOf('application/json') === -1) throw new Error('Non-JSON');
          return res.json();
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.items)) throw new Error('Invalid payload');
          applyData(data);
        })
        .catch(function () {
          if (window.ROCK_SERTAO_GALERIA_MANIFEST) {
            applyData(window.ROCK_SERTAO_GALERIA_MANIFEST);
          } else {
            applyData({ days: [], categories: [], items: [] });
          }
        });
    }

    renderSkeleton();
    loadGallery();
  }

  /* ==================== COMPATIBILIDADE DE ÂNCORAS ANTIGAS ==================== */
  function redirectLegacyLiveHash() {
    var hash = window.location.hash;
    if (hash === '#ao-vivo' || hash === '#galeria-ao-vivo') {
      var target = document.getElementById('galeria-shows') || document.getElementById('galeria-oficial');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    hydrateStandaloneDriveLinks();
    document.querySelectorAll('[data-shows-gallery]').forEach(initShowsGallery);
    redirectLegacyLiveHash();
  });
})();
