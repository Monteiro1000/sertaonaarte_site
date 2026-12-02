/* ==========================================================================
   THEME.JS — Alternância Claro / Escuro (padrão CLARO em toda nova visita)
   Ignora prefers-color-scheme; persiste escolha só na sessão (sessionStorage)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'sna_session_theme';

  function getStoredTheme() {
    try {
      var val = window.sessionStorage.getItem(STORAGE_KEY);
      return val === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function saveTheme(theme) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      // sessionStorage indisponível — segue apenas na memória da página
    }
  }

  function syncButtons(theme) {
    var isDark = theme === 'dark';
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute(
        'aria-label',
        isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'
      );
      var label = btn.querySelector('.theme-toggle__text');
      if (label) {
        label.textContent = isDark ? 'Claro' : 'Escuro';
      }
    });
  }

  function setTheme(theme, animate) {
    var next = theme === 'dark' ? 'dark' : 'light';
    var root = document.documentElement;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (animate && !reduceMotion) {
      root.classList.add('theme-transitioning');
      window.setTimeout(function () {
        root.classList.remove('theme-transitioning');
      }, 300);
    }

    root.setAttribute('data-theme', next);
    saveTheme(next);
    syncButtons(next);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var current = document.documentElement.getAttribute('data-theme') || getStoredTheme();
    syncButtons(current);

    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        setTheme(now === 'dark' ? 'light' : 'dark', true);
      });
    });
  });
})();
