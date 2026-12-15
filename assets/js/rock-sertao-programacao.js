/* ==========================================================================
   ROCK-SERTAO-PROGRAMACAO.JS — Abas Acessíveis da Programação Histórica (11/12 e 12/12/2026)
   Registro histórico dos dois dias da Edição Comemorativa de 25 Anos
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var tablist = document.querySelector('[data-festival-tabs]');
    if (!tablist) return;

    var tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (tab) {
      return document.getElementById(tab.getAttribute('aria-controls'));
    });

    function activateTab(targetTab, focusTab) {
      tabs.forEach(function (tab, idx) {
        var selected = tab === targetTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        if (panels[idx]) {
          panels[idx].hidden = !selected;
        }
      });

      if (focusTab) {
        targetTab.focus();
      }
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () {
        activateTab(tab, false);
      });

      tab.addEventListener('keydown', function (e) {
        var nextIdx = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          nextIdx = (idx + 1) % tabs.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          nextIdx = (idx - 1 + tabs.length) % tabs.length;
        } else if (e.key === 'Home') {
          nextIdx = 0;
        } else if (e.key === 'End') {
          nextIdx = tabs.length - 1;
        }

        if (nextIdx !== null) {
          e.preventDefault();
          activateTab(tabs[nextIdx], true);
        }
      });
    });

    if (tabs[0]) {
      activateTab(tabs[0], false);
    }
  });
})();
