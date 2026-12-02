/* ==========================================================================
   TRANSPARENCIA.JS — Modal de detalhes e anexos de convênios públicos
   ========================================================================== */
(function () {
  'use strict';

  var CONVENIOS = {
    '2025': {
      ano: '2025',
      objeto: 'Apoio financeiro para despesas de custeio.',
      projeto: 'Festival de Música e Arte Independente Rock Sertão',
      valor: 'R$ 85.000,00',
      status: 'Executado',
      foto: '../assets/img/transparencia/convenio-2025-emenda.webp',
      fotoAlt: 'Registro geral do projeto Rock Sertão apoiado por emenda parlamentar estadual',
      anexos: [
        { nome: 'Extrato da Proposta', url: '../documentos/2024emendaparlamentarestadual/extrato-da-proposta.pdf' },
        { nome: 'Termo de Fomento Datado e Assinado', url: '../documentos/2024emendaparlamentarestadual/fomento-datado-e-assinado.pdf' }
      ]
    },
    '2023': {
      ano: '2023',
      objeto: 'Realizar oficinas de capacitação com circuito de formação na cidade de Nossa Senhora da Glória - SE.',
      projeto: 'Circuito "Rock Sertão" de Formação',
      valor: 'R$ 330.000,00',
      status: 'Executado',
      foto: '../assets/img/transparencia/convenio-2023-circuito.webp',
      fotoAlt: 'Registro geral do Circuito Rock Sertão de Formação',
      anexos: [
        { nome: 'Extrato da Proposta', url: '../documentos/circuitoDeFormacao/ExtratoProposta.pdf' },
        { nome: 'Parecer de Mérito', url: '../documentos/circuitoDeFormacao/parecerdemerito.pdf' },
        { nome: 'Termo de Fomento', url: '../documentos/circuitoDeFormacao/termodefomento.pdf' }
      ]
    },
    '2022': {
      ano: '2022',
      objeto: 'Realização do festival "Rock Sertão 2023", na cidade de Nossa Senhora da Glória em Sergipe.',
      projeto: 'Rock Sertão 2023',
      valor: 'R$ 176.000,00',
      status: 'Executado',
      foto: '../assets/img/transparencia/convenio-2022-rock-sertao.webp',
      fotoAlt: 'Registro geral do festival Rock Sertão 2023',
      anexos: [
        { nome: 'Extrato da Proposta', url: '../documentos/rocksertao2023/ExtratoProposta.pdf' },
        { nome: 'Parecer Técnico', url: '../documentos/rocksertao2023/parecertecnico.pdf' },
        { nome: 'Termo de Fomento', url: '../documentos/rocksertao2023/termodefomento.pdf' }
      ]
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var modal = document.getElementById('convenio-modal');
    if (!modal) return;

    var titleEl = document.getElementById('convenio-modal-title');
    var photoWrap = document.getElementById('convenio-modal-photo');
    var anoEl = document.getElementById('convenio-ano');
    var projetoEl = document.getElementById('convenio-projeto');
    var objetoEl = document.getElementById('convenio-objeto');
    var valorEl = document.getElementById('convenio-valor');
    var statusEl = document.getElementById('convenio-status');
    var anexosEl = document.getElementById('convenio-anexos');
    var closeBtn = modal.querySelector('.modal__close');
    var lastFocused = null;

    function openConvenio(id) {
      var data = CONVENIOS[id];
      if (!data) return;

      lastFocused = document.activeElement;
      titleEl.textContent = 'Convênio ' + data.ano + ' — ' + data.projeto;
      anoEl.textContent = data.ano;
      projetoEl.textContent = data.projeto;
      objetoEl.textContent = data.objeto;
      valorEl.textContent = data.valor;
      statusEl.textContent = data.status;

      photoWrap.innerHTML = '';
      var img = document.createElement('img');
      img.src = data.foto;
      img.alt = data.fotoAlt;
      img.loading = 'lazy';
      img.decoding = 'async';
      photoWrap.appendChild(img);

      anexosEl.innerHTML = '';
      data.anexos.forEach(function (anexo) {
        var li = document.createElement('li');
        li.className = 'doc-item';
        li.innerHTML =
          '<div class="doc-item__info">' +
            '<span class="doc-item__icon" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' +
            '</span>' +
            '<div>' +
              '<p class="doc-item__title"></p>' +
              '<p class="doc-item__meta">Documento oficial em PDF</p>' +
            '</div>' +
          '</div>' +
          '<a class="btn btn--ghost btn--sm" target="_blank" rel="noopener noreferrer">Abrir PDF</a>';
        li.querySelector('.doc-item__title').textContent = anexo.nome;
        li.querySelector('a').href = anexo.url;
        anexosEl.appendChild(li);
      });

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeConvenio() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    document.querySelectorAll('[data-convenio-open]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        openConvenio(trigger.getAttribute('data-convenio-open'));
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeConvenio);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeConvenio();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeConvenio();
      }
    });
  });
})();
