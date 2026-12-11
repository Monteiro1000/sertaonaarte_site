/* ==========================================================================
   AO-VIVO.JS — Hub de Cobertura em Tempo Real (Rock Sertão 25 Anos)
   - Fonte primária: codigo/ao-vivo-api.php (leitura live no servidor)
   - Fallback estático: window.ROCK_SERTAO_AO_VIVO_MANIFEST (assets/ao-vivo/manifest.js)
   - Filtros dinâmicos por pasta, paginação 4G/5G, estados vazios, fallback de
     erro de mídia e Lightbox fullscreen para FOTOS e VÍDEOS com swipe e teclado.
   ========================================================================== */
(function () {
  'use strict';

  var PAGE_SIZE = 12;
  var AUTO_REFRESH_MS = 60000;

  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
  var ICON_REFRESH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>';
  var ICON_CAMERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  var ICON_BROKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

  /* ==================== LIGHTBOX UNIFICADO (FOTO + VÍDEO + SWIPE) ==================== */
  var lightbox = null;
  var lbMediaWrap = null;
  var lbCaption = null;
  var lbClose = null;
  var lbPrev = null;
  var lbNext = null;
  var lbItems = [];
  var lbIndex = 0;
  var lbBasePath = '';
  var lbLastFocus = null;
  var touchStartX = 0;
  var touchStartY = 0;

  function ensureLightbox() {
    if (lightbox) return;

    lightbox = document.createElement('div');
    lightbox.className = 'live-lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', 'Visualizador de mídia ao vivo');
    lightbox.setAttribute('aria-hidden', 'true');

    lightbox.innerHTML =
      '<button type="button" class="live-lightbox__close" aria-label="Fechar visualizador">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
      '</button>' +
      '<button type="button" class="live-lightbox__nav live-lightbox__nav--prev" aria-label="Mídia anterior">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
      '</button>' +
      '<figure class="live-lightbox__stage">' +
        '<div class="live-lightbox__media-wrap"></div>' +
        '<figcaption class="live-lightbox__caption"></figcaption>' +
      '</figure>' +
      '<button type="button" class="live-lightbox__nav live-lightbox__nav--next" aria-label="Próxima mídia">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '</button>';

    document.body.appendChild(lightbox);

    lbMediaWrap = lightbox.querySelector('.live-lightbox__media-wrap');
    lbCaption = lightbox.querySelector('.live-lightbox__caption');
    lbClose = lightbox.querySelector('.live-lightbox__close');
    lbPrev = lightbox.querySelector('.live-lightbox__nav--prev');
    lbNext = lightbox.querySelector('.live-lightbox__nav--next');

    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    lbNext.addEventListener('click', function () { stepLightbox(1); });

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
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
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
      video.className = 'live-lightbox__video';
      video.src = url;
      video.controls = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.preload = 'metadata';
      video.autoplay = true;
      lbMediaWrap.appendChild(video);
    } else {
      var img = document.createElement('img');
      img.className = 'live-lightbox__img';
      img.src = url;
      img.alt = item.title || item.categoryLabel || 'Registro ao vivo do Rock Sertão';
      lbMediaWrap.appendChild(img);
    }

    lbCaption.textContent = '';
    var pill = document.createElement('span');
    pill.className = 'live-lightbox__pill';
    pill.textContent = item.categoryLabel || 'Ao Vivo';
    lbCaption.appendChild(pill);

    var info = document.createElement('span');
    var parts = [];
    if (item.capturedAt) parts.push(item.capturedAt);
    parts.push((lbIndex + 1) + ' / ' + lbItems.length);
    info.textContent = parts.join(' • ');
    lbCaption.appendChild(info);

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

  function isLightboxOpen() {
    return Boolean(lightbox && lightbox.classList.contains('is-open'));
  }

  /* ==================== COMPONENTE DE HUB AO VIVO ==================== */
  function formatHourNow() {
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    return hh + ':' + mm;
  }

  function createFallbackNode(label) {
    var box = document.createElement('div');
    box.className = 'live-card__fallback';
    box.innerHTML = ICON_BROKEN;
    var span = document.createElement('span');
    span.textContent = label || 'Mídia indisponível';
    box.appendChild(span);
    return box;
  }

  function initHub(root) {
    var basePath = root.getAttribute('data-base-path') || '';
    var mode = root.getAttribute('data-mode') || 'full';
    var previewLimit = parseInt(root.getAttribute('data-limit') || '6', 10);
    var fullUrl = root.getAttribute('data-full-url') || '';

    var filtersEl = root.querySelector('[data-live-filters]');
    var gridEl = root.querySelector('[data-live-grid]');
    var statusEl = root.querySelector('[data-live-status]');
    var refreshBtn = root.querySelector('[data-live-refresh]');
    var moreWrapEl = root.querySelector('[data-live-more]');

    var state = {
      categories: [],
      items: [],
      activeCategory: 'all',
      visibleCount: mode === 'preview' ? previewLimit : PAGE_SIZE,
      loading: false,
      source: 'init',
    };

    function renderSkeleton() {
      if (!gridEl) return;
      gridEl.textContent = '';
      var count = mode === 'preview' ? 6 : 8;
      for (var i = 0; i < count; i++) {
        var sk = document.createElement('div');
        sk.className = 'live-skeleton';
        sk.setAttribute('aria-hidden', 'true');
        gridEl.appendChild(sk);
      }
    }

    function getFilteredItems() {
      if (state.activeCategory === 'all') return state.items;
      return state.items.filter(function (item) {
        return item.category === state.activeCategory;
      });
    }

    function renderFilters() {
      if (!filtersEl) return;
      filtersEl.textContent = '';

      var allBtn = createFilterButton('all', 'Todos', state.items.length);
      filtersEl.appendChild(allBtn);

      state.categories.forEach(function (cat) {
        filtersEl.appendChild(createFilterButton(cat.slug, cat.label, cat.count));
      });
    }

    function createFilterButton(slug, label, count) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'live-filter-btn';
      btn.setAttribute('aria-pressed', String(state.activeCategory === slug));

      var txt = document.createElement('span');
      txt.textContent = label;
      btn.appendChild(txt);

      var badge = document.createElement('span');
      badge.className = 'live-filter-btn__count';
      badge.textContent = String(count);
      btn.appendChild(badge);

      btn.addEventListener('click', function () {
        state.activeCategory = slug;
        state.visibleCount = mode === 'preview' ? previewLimit : PAGE_SIZE;
        renderFilters();
        renderGrid();
      });

      return btn;
    }

    function renderEmptyState(categoryLabel) {
      var box = document.createElement('div');
      box.className = 'live-empty';

      var icon = document.createElement('span');
      icon.className = 'live-empty__icon';
      icon.innerHTML = ICON_CAMERA;
      box.appendChild(icon);

      var title = document.createElement('h3');
      title.className = 'live-empty__title';
      title.textContent = categoryLabel
        ? 'Ainda sem mídias em "' + categoryLabel + '"'
        : 'Cobertura ao vivo sendo preparada';
      box.appendChild(title);

      var text = document.createElement('p');
      text.className = 'live-empty__text';
      text.textContent = categoryLabel
        ? 'Assim que novos registros chegarem nesta categoria durante o festival, eles aparecerão aqui automaticamente.'
        : 'As primeiras fotos e vídeos direto da Praça de Eventos serão publicados aqui em instantes.';
      box.appendChild(text);

      if (state.activeCategory !== 'all' && state.items.length > 0) {
        var backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'btn btn--primary btn--sm';
        backBtn.textContent = 'Ver todos os registros (' + state.items.length + ')';
        backBtn.addEventListener('click', function () {
          state.activeCategory = 'all';
          state.visibleCount = mode === 'preview' ? previewLimit : PAGE_SIZE;
          renderFilters();
          renderGrid();
        });
        box.appendChild(backBtn);
      }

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

      var slice = filtered.slice(0, state.visibleCount);

      slice.forEach(function (item, idx) {
        var figure = document.createElement('figure');
        figure.className = 'live-card';

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'live-card__trigger';
        btn.setAttribute(
          'aria-label',
          'Ampliar ' + (item.type === 'video' ? 'vídeo' : 'foto') + ': ' + (item.categoryLabel || 'Ao Vivo')
        );

        var url = basePath + item.src;

        if (item.type === 'video') {
          var vid = document.createElement('video');
          vid.className = 'live-card__media';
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
          playBadge.className = 'live-card__play';
          playBadge.innerHTML = ICON_PLAY;
          btn.appendChild(playBadge);
        } else {
          var img = document.createElement('img');
          img.className = 'live-card__media';
          img.src = url;
          img.alt = item.title || item.categoryLabel || 'Registro ao vivo do Rock Sertão';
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
        scrim.className = 'live-card__scrim';
        scrim.setAttribute('aria-hidden', 'true');
        btn.appendChild(scrim);

        var badges = document.createElement('div');
        badges.className = 'live-card__badges';

        var catTag = document.createElement('span');
        catTag.className = 'live-card__tag';
        catTag.textContent = item.categoryLabel || 'Ao Vivo';
        badges.appendChild(catTag);

        if (idx === 0 && state.activeCategory === 'all') {
          var newTag = document.createElement('span');
          newTag.className = 'live-card__tag live-card__tag--new';
          newTag.textContent = 'Recente';
          badges.appendChild(newTag);
        }
        btn.appendChild(badges);

        var footer = document.createElement('div');
        footer.className = 'live-card__footer';

        var typeLabel = document.createElement('span');
        typeLabel.textContent = item.type === 'video' ? 'Vídeo' : 'Foto';
        footer.appendChild(typeLabel);

        if (item.capturedAt) {
          var time = document.createElement('span');
          time.className = 'live-card__time';
          time.textContent = item.capturedAt;
          footer.appendChild(time);
        }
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
            ? 'Ver todos os ' + totalFiltered + ' registros ao vivo'
            : 'Abrir Hub Completo Ao Vivo';
          moreWrapEl.appendChild(link);
        }
        return;
      }

      var remaining = totalFiltered - shown;
      if (remaining > 0) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn--secondary';
        btn.textContent = 'Carregar mais registros (restam ' + remaining + ')';
        btn.addEventListener('click', function () {
          state.visibleCount += PAGE_SIZE;
          renderGrid();
        });
        moreWrapEl.appendChild(btn);
      }
    }

    function updateStatus() {
      if (!statusEl) return;
      var total = state.items.length;
      var label = total === 1 ? '1 registro' : total + ' registros';
      statusEl.textContent = label + ' • Atualizado às ' + formatHourNow();
    }

    function applyData(data) {
      state.categories = Array.isArray(data.categories) ? data.categories : [];
      state.items = Array.isArray(data.items) ? data.items : [];
      state.source = data.source || 'api';

      // Mantém categoria ativa se ainda existir, senão volta para 'all'
      if (state.activeCategory !== 'all') {
        var exists = state.categories.some(function (c) { return c.slug === state.activeCategory; });
        if (!exists) state.activeCategory = 'all';
      }

      renderFilters();
      renderGrid();
      updateStatus();
    }

    function fetchFeed(isManual) {
      if (state.loading) return;
      state.loading = true;
      if (refreshBtn) refreshBtn.classList.add('is-loading');

      var endpoint = basePath + 'codigo/ao-vivo-api.php?_t=' + Date.now();

      fetch(endpoint, { cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          var ct = res.headers.get('content-type') || '';
          if (ct.indexOf('application/json') === -1) {
            throw new Error('Non-JSON response');
          }
          return res.json();
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.items)) {
            throw new Error('Invalid payload');
          }
          applyData(data);
        })
        .catch(function () {
          // Fallback automático para o manifesto estático (assets/ao-vivo/manifest.js)
          if (window.ROCK_SERTAO_AO_VIVO_MANIFEST) {
            applyData(window.ROCK_SERTAO_AO_VIVO_MANIFEST);
          } else if (isManual && statusEl) {
            statusEl.textContent = 'Não foi possível atualizar agora. Tente novamente.';
          } else {
            applyData({ categories: [], items: [], source: 'empty' });
          }
        })
        .finally(function () {
          state.loading = false;
          if (refreshBtn) refreshBtn.classList.remove('is-loading');
        });
    }

    if (refreshBtn) {
      refreshBtn.innerHTML = ICON_REFRESH + '<span>Atualizar</span>';
      refreshBtn.addEventListener('click', function () {
        fetchFeed(true);
      });
    }

    renderSkeleton();
    fetchFeed(false);

    if (mode === 'full') {
      window.setInterval(function () {
        if (document.visibilityState === 'visible' && !isLightboxOpen()) {
          fetchFeed(false);
        }
      }, AUTO_REFRESH_MS);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-live-hub]').forEach(initHub);
  });
})();
