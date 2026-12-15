/* ==========================================================================
   GALERIA-PUBLICO.JS — Galeria Oficial do Público (Rock Sertão 25 Anos)
   - Leitura 100% dinâmica das fotos com marca d'água em `assets/galeria-publico/`
     via `codigo/galeria-publico-api.php` com fallback instantâneo para `manifest.js`.
   - Filtros automáticos por dia/subpasta (Todas, Sexta-feira, Sábado, etc.).
   - Paginação progressiva de 24 em 24 fotos + miniaturas leves com lazy loading.
   - Botão de DOWNLOAD DIRETO no card e em destaque no Lightbox em tela cheia
     (usando Blob + download para baixar diretamente em desktop e mobile).
   ========================================================================== */
(function () {
  'use strict';

  var DEFAULT_PAGE_SIZE = 24;

  var ICON_DOWNLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  var ICON_BROKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

  /* ==================== DOWNLOAD DIRETO (DESKTOP E MOBILE) ==================== */
  function triggerAnchorDownload(href, filename) {
    var a = document.createElement('a');
    a.href = href;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () {
      a.remove();
    }, 150);
  }

  function downloadPhotoDirect(url, filename, onFeedback) {
    var cleanName = filename || 'rock-sertao-foto.jpg';

    if (typeof window.fetch === 'function' && window.URL && typeof window.URL.createObjectURL === 'function') {
      if (onFeedback) onFeedback('loading');
      fetch(url, { cache: 'force-cache' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.blob();
        })
        .then(function (blob) {
          var objectUrl = window.URL.createObjectURL(blob);
          triggerAnchorDownload(objectUrl, cleanName);
          window.setTimeout(function () {
            window.URL.revokeObjectURL(objectUrl);
          }, 4000);
          if (onFeedback) onFeedback('done');
        })
        .catch(function () {
          // Fallback para protocolo file:// ou restrições locais
          triggerAnchorDownload(url, cleanName);
          if (onFeedback) onFeedback('done');
        });
      return;
    }

    triggerAnchorDownload(url, cleanName);
    if (onFeedback) onFeedback('done');
  }

  /* ==================== LIGHTBOX FULLSCREEN (TECLADO + SWIPE + DOWNLOAD HD) ==================== */
  var lightbox = null;
  var lbMediaWrap = null;
  var lbCaption = null;
  var lbCounter = null;
  var lbDownload = null;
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

  function showLightboxToast(msg) {
    if (!lbToast) return;
    lbToast.textContent = msg;
    lbToast.classList.add('is-visible');
    if (lbToastTimer) window.clearTimeout(lbToastTimer);
    lbToastTimer = window.setTimeout(function () {
      lbToast.classList.remove('is-visible');
    }, 2400);
  }

  function ensureLightbox() {
    if (lightbox) return;

    lightbox = document.createElement('div');
    lightbox.className = 'pub-lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', 'Visualizador em tela cheia da Galeria do Público');
    lightbox.setAttribute('aria-hidden', 'true');

    lightbox.innerHTML =
      '<div class="pub-lightbox__topbar">' +
        '<div class="pub-lightbox__counter" data-lb-counter></div>' +
        '<div class="pub-lightbox__top-actions">' +
          '<button type="button" class="pub-lightbox__download" data-lb-download aria-label="Baixar foto atual em alta resolução">' +
            ICON_DOWNLOAD + '<span>Baixar foto</span>' +
          '</button>' +
          '<button type="button" class="pub-lightbox__close" data-lb-close aria-label="Fechar visualizador">' +
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="pub-lightbox__nav pub-lightbox__nav--prev" data-lb-prev aria-label="Foto anterior">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
      '</button>' +
      '<figure class="pub-lightbox__stage">' +
        '<div class="pub-lightbox__media-wrap" data-lb-media></div>' +
        '<figcaption class="pub-lightbox__caption" data-lb-caption></figcaption>' +
      '</figure>' +
      '<button type="button" class="pub-lightbox__nav pub-lightbox__nav--next" data-lb-next aria-label="Próxima foto">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>' +
      '</button>' +
      '<div class="pub-lightbox__toast" data-lb-toast role="status" aria-live="polite"></div>';

    document.body.appendChild(lightbox);

    lbMediaWrap = lightbox.querySelector('[data-lb-media]');
    lbCaption = lightbox.querySelector('[data-lb-caption]');
    lbCounter = lightbox.querySelector('[data-lb-counter]');
    lbDownload = lightbox.querySelector('[data-lb-download]');
    lbClose = lightbox.querySelector('[data-lb-close]');
    lbPrev = lightbox.querySelector('[data-lb-prev]');
    lbNext = lightbox.querySelector('[data-lb-next]');
    lbToast = lightbox.querySelector('[data-lb-toast]');

    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    lbNext.addEventListener('click', function () { stepLightbox(1); });

    lbDownload.addEventListener('click', function () {
      var item = lbItems[lbIndex];
      if (!item) return;
      var url = lbBasePath + item.src;
      var filename = item.downloadName || ('rock-sertao-foto-' + String(lbIndex + 1).padStart(2, '0') + '.jpg');
      downloadPhotoDirect(url, filename, function (status) {
        if (status === 'loading') {
          lbDownload.innerHTML = ICON_DOWNLOAD + '<span>Baixando...</span>';
        } else {
          lbDownload.innerHTML = ICON_CHECK + '<span>Baixado!</span>';
          showLightboxToast('Download iniciado: ' + filename);
          window.setTimeout(function () {
            lbDownload.innerHTML = ICON_DOWNLOAD + '<span>Baixar foto</span>';
          }, 1800);
        }
      });
    });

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

  function renderLightboxSlide() {
    var item = lbItems[lbIndex];
    if (!item) return;

    lbMediaWrap.textContent = '';

    var img = document.createElement('img');
    img.className = 'pub-lightbox__img';
    img.src = lbBasePath + item.src;
    img.alt = item.title || 'Foto oficial do público — Rock Sertão 25 Anos';
    img.decoding = 'async';
    lbMediaWrap.appendChild(img);

    lbCounter.textContent = (lbIndex + 1) + ' / ' + lbItems.length;
    lbDownload.innerHTML = ICON_DOWNLOAD + '<span>Baixar foto</span>';

    lbCaption.textContent = '';
    var pill = document.createElement('span');
    pill.className = 'pub-lightbox__pill';
    pill.textContent = item.categoryLabel || 'Rock Sertão 25 Anos';
    lbCaption.appendChild(pill);

    var info = document.createElement('span');
    info.textContent = 'Galeria Oficial do Público • Rock Sertão 25 Anos';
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
    lbMediaWrap.textContent = '';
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

  /* ==================== COMPONENTE DE GALERIA DO PÚBLICO ==================== */
  function createFallbackNode() {
    var box = document.createElement('div');
    box.className = 'pub-card__fallback';
    box.innerHTML = ICON_BROKEN;
    var span = document.createElement('span');
    span.textContent = 'Foto indisponível';
    box.appendChild(span);
    return box;
  }

  function initPublicGallery(root) {
    var basePath = root.getAttribute('data-base-path') || '';
    var pageSize = parseInt(root.getAttribute('data-page-size') || String(DEFAULT_PAGE_SIZE), 10);
    var fullUrl = root.getAttribute('data-full-url') || '';

    var filtersEl = root.querySelector('[data-pub-filters]');
    var gridEl = root.querySelector('[data-pub-grid]');
    var statusEl = root.querySelector('[data-pub-status]');
    var moreWrapEl = root.querySelector('[data-pub-more]');

    var state = {
      categories: [],
      items: [],
      activeCategory: 'all',
      visibleCount: pageSize,
    };

    function renderSkeleton() {
      if (!gridEl) return;
      gridEl.classList.remove('pub-grid--empty');
      gridEl.textContent = '';
      var count = Math.min(pageSize, 12);
      for (var i = 0; i < count; i++) {
        var sk = document.createElement('div');
        sk.className = 'pub-skeleton';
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

    function createFilterButton(slug, label, count) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pub-filter-btn';
      btn.setAttribute('aria-pressed', String(state.activeCategory === slug));

      var txt = document.createElement('span');
      txt.textContent = label;
      btn.appendChild(txt);

      var badge = document.createElement('span');
      badge.className = 'pub-filter-btn__count';
      badge.textContent = String(count);
      btn.appendChild(badge);

      btn.addEventListener('click', function () {
        state.activeCategory = slug;
        state.visibleCount = pageSize;
        renderFilters();
        renderGrid();
      });

      return btn;
    }

    function renderFilters() {
      if (!filtersEl) return;
      filtersEl.textContent = '';

      filtersEl.appendChild(createFilterButton('all', 'Todas as Fotos', state.items.length));
      state.categories.forEach(function (cat) {
        filtersEl.appendChild(createFilterButton(cat.slug, cat.label, cat.count));
      });
    }

    function updateStatus(shown, totalFiltered) {
      if (!statusEl) return;
      if (!totalFiltered) {
        statusEl.textContent = '0 fotos';
        return;
      }
      statusEl.textContent = 'Exibindo ' + shown + ' de ' + totalFiltered + ' fotos';
    }

    function renderMoreControls(totalFiltered, shown) {
      if (!moreWrapEl) return;
      moreWrapEl.textContent = '';
      if (!totalFiltered) return;

      var progress = document.createElement('p');
      progress.className = 'pub-progress-text';
      progress.textContent = 'Mostrando ' + shown + ' de ' + totalFiltered + ' fotos do público';
      moreWrapEl.appendChild(progress);

      var actions = document.createElement('div');
      actions.className = 'pub-more-actions';

      var remaining = totalFiltered - shown;
      if (remaining > 0) {
        var nextBatch = Math.min(pageSize, remaining);
        var loadBtn = document.createElement('button');
        loadBtn.type = 'button';
        loadBtn.className = 'btn btn--primary';
        loadBtn.textContent = 'Carregar mais ' + nextBatch + ' fotos (restam ' + remaining + ')';
        loadBtn.addEventListener('click', function () {
          state.visibleCount += pageSize;
          renderGrid();
        });
        actions.appendChild(loadBtn);
      }

      if (fullUrl) {
        var fullLink = document.createElement('a');
        fullLink.className = 'btn btn--secondary';
        fullLink.href = fullUrl;
        fullLink.textContent = 'Abrir página completa da galeria';
        actions.appendChild(fullLink);
      }

      if (actions.childNodes.length) {
        moreWrapEl.appendChild(actions);
      }
    }

    function renderGrid() {
      if (!gridEl) return;
      gridEl.textContent = '';

      var filtered = getFilteredItems();

      if (!filtered.length) {
        gridEl.classList.add('pub-grid--empty');
        var empty = document.createElement('div');
        empty.className = 'pub-empty';

        var h3 = document.createElement('h3');
        h3.className = 'pub-empty__title';
        h3.textContent = 'Nenhuma foto encontrada neste filtro';
        empty.appendChild(h3);

        var p = document.createElement('p');
        p.className = 'pub-empty__text';
        p.textContent = 'Selecione outro dia ou visualize todas as fotos oficiais do público.';
        empty.appendChild(p);

        gridEl.appendChild(empty);
        updateStatus(0, 0);
        renderMoreControls(0, 0);
        return;
      }

      gridEl.classList.remove('pub-grid--empty');
      var slice = filtered.slice(0, state.visibleCount);

      slice.forEach(function (item, idx) {
        var figure = document.createElement('figure');
        figure.className = 'pub-card';

        var mediaWrap = document.createElement('div');
        mediaWrap.className = 'pub-card__media-wrap';

        var openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'pub-card__open';
        openBtn.setAttribute(
          'aria-label',
          'Ampliar ' + (item.title || ('foto do público ' + (idx + 1)))
        );

        var img = document.createElement('img');
        img.className = 'pub-card__img';
        img.src = basePath + (item.thumb || item.src);
        img.alt = item.title || 'Público do Festival Rock Sertão 25 Anos';
        img.loading = 'lazy';
        img.decoding = 'async';
        if (item.width && item.height) {
          img.width = item.width;
          img.height = item.height;
        }
        img.addEventListener('error', function () {
          img.remove();
          openBtn.insertBefore(createFallbackNode(), openBtn.firstChild);
        });
        openBtn.appendChild(img);

        var scrim = document.createElement('span');
        scrim.className = 'pub-card__scrim';
        scrim.setAttribute('aria-hidden', 'true');
        openBtn.appendChild(scrim);

        var dayBadge = document.createElement('span');
        dayBadge.className = 'pub-card__day';
        dayBadge.textContent = item.shortLabel || item.categoryLabel || '25 Anos';
        openBtn.appendChild(dayBadge);

        openBtn.addEventListener('click', function () {
          openLightbox(filtered, idx, basePath);
        });

        var dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'pub-card__download';
        dlBtn.setAttribute('aria-label', 'Baixar foto ' + (item.downloadName || (idx + 1)));
        dlBtn.innerHTML = ICON_DOWNLOAD + '<span>Baixar foto</span>';
        dlBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          var fullHref = basePath + item.src;
          var dlName = item.downloadName || ('rock-sertao-foto-' + String(idx + 1).padStart(2, '0') + '.jpg');
          downloadPhotoDirect(fullHref, dlName, function (status) {
            if (status === 'loading') {
              dlBtn.innerHTML = ICON_DOWNLOAD + '<span>Baixando...</span>';
            } else {
              dlBtn.classList.add('is-done');
              dlBtn.innerHTML = ICON_CHECK + '<span>Baixado!</span>';
              window.setTimeout(function () {
                dlBtn.classList.remove('is-done');
                dlBtn.innerHTML = ICON_DOWNLOAD + '<span>Baixar foto</span>';
              }, 1800);
            }
          });
        });

        mediaWrap.appendChild(openBtn);
        mediaWrap.appendChild(dlBtn);
        figure.appendChild(mediaWrap);
        gridEl.appendChild(figure);
      });

      updateStatus(slice.length, filtered.length);
      renderMoreControls(filtered.length, slice.length);
    }

    function applyData(data) {
      state.categories = Array.isArray(data.categories) ? data.categories : [];
      state.items = Array.isArray(data.items) ? data.items : [];
      renderFilters();
      renderGrid();
    }

    function loadGallery() {
      var endpoint = basePath + 'codigo/galeria-publico-api.php';

      fetch(endpoint, { cache: 'default' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          var ct = res.headers.get('content-type') || '';
          if (ct.indexOf('application/json') === -1) throw new Error('Non-JSON');
          return res.json();
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.items) || !data.items.length) {
            throw new Error('Empty payload');
          }
          applyData(data);
        })
        .catch(function () {
          if (window.ROCK_SERTAO_PUBLICO_MANIFEST) {
            applyData(window.ROCK_SERTAO_PUBLICO_MANIFEST);
          } else {
            applyData({ categories: [], items: [] });
          }
        });
    }

    renderSkeleton();
    loadGallery();
  }

  /* Compatibilidade para âncoras antigas (#ao-vivo, #galeria-shows, #galeria-ao-vivo) */
  function redirectLegacyHashes() {
    var hash = window.location.hash;
    if (hash === '#ao-vivo' || hash === '#galeria-ao-vivo' || hash === '#galeria-shows' || hash === '#galeria-oficial') {
      var target = document.getElementById('galeria-publico');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-public-gallery]').forEach(initPublicGallery);
    redirectLegacyHashes();
  });
})();
