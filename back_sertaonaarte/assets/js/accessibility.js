/* ==========================================================================
   ACCESSIBILITY.JS — Widget de Acessibilidade Global (Fonte + Alto Contraste)
   ========================================================================== */
(function () {
  'use strict';

  var FONT_KEY = 'sna_font_size';
  var CONTRAST_KEY = 'sna_high_contrast';
  var BASE_SIZE = 16;
  var MIN_SIZE = 14;
  var MAX_SIZE = 22;
  var STEP = 2;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function applyStoredPreferences() {
    var savedSize = parseInt(localStorage.getItem(FONT_KEY), 10);
    var size = Number.isFinite(savedSize) ? clamp(savedSize, MIN_SIZE, MAX_SIZE) : BASE_SIZE;
    document.documentElement.style.fontSize = size + 'px';

    var highContrast = localStorage.getItem(CONTRAST_KEY) === '1';
    if (highContrast) {
      document.documentElement.setAttribute('data-contrast', 'high');
    } else {
      document.documentElement.removeAttribute('data-contrast');
    }
    return { size: size, highContrast: highContrast };
  }

  // Aplica imediatamente para evitar flash visual
  var state = applyStoredPreferences();

  document.addEventListener('DOMContentLoaded', function () {
    // Injeta o widget de forma consistente em todas as páginas
    var wrapper = document.createElement('div');
    wrapper.className = 'a11y-widget';
    wrapper.innerHTML =
      '<div class="a11y-panel" id="a11y-panel" role="dialog" aria-label="Opções de acessibilidade" aria-hidden="true">' +
        '<div class="a11y-panel__header">' +
          '<span class="a11y-panel__title">Acessibilidade</span>' +
          '<span class="a11y-panel__scale" id="a11y-scale-label">100%</span>' +
        '</div>' +
        '<div class="a11y-panel__actions">' +
          '<button type="button" class="a11y-btn" id="a11y-font-inc">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>' +
            '<span>Aumentar texto</span>' +
          '</button>' +
          '<button type="button" class="a11y-btn" id="a11y-font-dec">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>' +
            '<span>Diminuir texto</span>' +
          '</button>' +
          '<button type="button" class="a11y-btn" id="a11y-font-reset">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>' +
            '<span>Tamanho padrão</span>' +
          '</button>' +
          '<button type="button" class="a11y-btn" id="a11y-contrast" aria-pressed="false">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/></svg>' +
            '<span>Alto contraste</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="a11y-fab" id="a11y-fab" aria-label="Abrir opções de acessibilidade" aria-expanded="false" aria-controls="a11y-panel" title="Acessibilidade">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<circle cx="12" cy="4.5" r="1.5"/>' +
          '<path d="M5 8.5h14"/>' +
          '<path d="M12 8.5v5.5"/>' +
          '<path d="M9 20l3-6 3 6"/>' +
        '</svg>' +
      '</button>';

    document.body.appendChild(wrapper);

    var fab = document.getElementById('a11y-fab');
    var panel = document.getElementById('a11y-panel');
    var scaleLabel = document.getElementById('a11y-scale-label');
    var incBtn = document.getElementById('a11y-font-inc');
    var decBtn = document.getElementById('a11y-font-dec');
    var resetBtn = document.getElementById('a11y-font-reset');
    var contrastBtn = document.getElementById('a11y-contrast');

    function syncUI() {
      var pct = Math.round((state.size / BASE_SIZE) * 100);
      scaleLabel.textContent = pct + '%';
      contrastBtn.setAttribute('aria-pressed', String(state.highContrast));
      incBtn.disabled = state.size >= MAX_SIZE;
      decBtn.disabled = state.size <= MIN_SIZE;
    }

    function setFontSize(size) {
      state.size = clamp(size, MIN_SIZE, MAX_SIZE);
      document.documentElement.style.fontSize = state.size + 'px';
      localStorage.setItem(FONT_KEY, String(state.size));
      syncUI();
    }

    function setContrast(enabled) {
      state.highContrast = Boolean(enabled);
      if (state.highContrast) {
        document.documentElement.setAttribute('data-contrast', 'high');
      } else {
        document.documentElement.removeAttribute('data-contrast');
      }
      localStorage.setItem(CONTRAST_KEY, state.highContrast ? '1' : '0');
      syncUI();
    }

    function setOpen(open) {
      panel.classList.toggle('is-open', open);
      panel.setAttribute('aria-hidden', String(!open));
      fab.setAttribute('aria-expanded', String(open));
    }

    syncUI();

    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!panel.classList.contains('is-open'));
    });

    panel.addEventListener('click', function (e) {
      e.stopPropagation();
    });

    document.addEventListener('click', function () {
      if (panel.classList.contains('is-open')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) {
        setOpen(false);
        fab.focus();
      }
    });

    incBtn.addEventListener('click', function () {
      setFontSize(state.size + STEP);
    });

    decBtn.addEventListener('click', function () {
      setFontSize(state.size - STEP);
    });

    resetBtn.addEventListener('click', function () {
      setFontSize(BASE_SIZE);
    });

    contrastBtn.addEventListener('click', function () {
      setContrast(!state.highContrast);
    });
  });

  // Inicializa o widget VLibras após o carregamento da página (sem script inline)
  window.addEventListener('load', function () {
    if (window.VLibras && window.VLibras.Widget) {
      new window.VLibras.Widget('https://vlibras.gov.br/app');
    }
  });
})();
