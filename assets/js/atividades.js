/* ==========================================================================
   ATIVIDADES.JS — Modal sob demanda das Atividades Formativas (Etapa II)
   Carrega as fotos WebP apenas quando a atividade é aberta (zero peso no load)
   ========================================================================== */
(function () {
  'use strict';

  var ATIVIDADES = {
    1: {
      tipo: 'Palestra',
      eixo: 'Formação continuada',
      titulo: 'Vozes Negras de Sergipe',
      paragrafos: [
        'Reflexão e debate sobre narrativas étnico-raciais na história cultural do sertão. Uma palestra que explora as vozes negras na produção musical e cultural sergipana, com foco na história do Rock Sertão e suas raízes.',
        'Descubra como a negritude é expressa através da música, do corpo e da palavra no interior sergipano, entendendo as contribuições essenciais de artistas negros para a consolidação da cena cultural.'
      ],
      imagens: [
        { src: '../assets/img/atividades/palestra-vozes-negras-capa.webp', alt: 'Material de divulgação da palestra Vozes Negras de Sergipe' },
        { src: '../assets/img/atividades/palestra-vozes-negras-01.webp', alt: 'Palestra Vozes Negras de Sergipe — registro do encontro' },
        { src: '../assets/img/atividades/palestra-vozes-negras-02.webp', alt: 'Participantes reunidos na palestra Vozes Negras de Sergipe' },
        { src: '../assets/img/atividades/palestra-vozes-negras-03.webp', alt: 'Debate sobre narrativas culturais na palestra Vozes Negras de Sergipe' },
        { src: '../assets/img/atividades/palestra-vozes-negras-04.webp', alt: 'Público acompanhando a palestra Vozes Negras de Sergipe' },
        { src: '../assets/img/atividades/palestra-vozes-negras-05.webp', alt: 'Encerramento da palestra Vozes Negras de Sergipe' }
      ]
    },
    2: {
      tipo: 'Workshop',
      eixo: 'Técnica e produção',
      titulo: 'Produção com Riquelme',
      paragrafos: [
        'Capacitação prática em produção de áudio e técnicas modernas de gravação. Workshop intensivo focando em estúdio, mixagem e masterização com especialista reconhecido.',
        'Aprenda os fundamentos da produção musical profissional, desde técnicas de captação até o mastering final, com um produtor experiente que compartilha seu conhecimento e prática acumulada.'
      ],
      imagens: [
        { src: '../assets/img/atividades/workshop-riquelme-capa.webp', alt: 'Divulgação do Workshop de Produção com Riquelme' },
        { src: '../assets/img/atividades/workshop-riquelme-01.webp', alt: 'Workshop de produção musical com Riquelme em andamento' },
        { src: '../assets/img/atividades/workshop-riquelme-02.webp', alt: 'Demonstração prática no Workshop com Riquelme' },
        { src: '../assets/img/atividades/workshop-riquelme-03.webp', alt: 'Interação com o público no Workshop com Riquelme' }
      ]
    },
    3: {
      tipo: 'Oficina',
      eixo: 'Criação musical',
      titulo: 'Som Azul',
      paragrafos: [
        'Exploração criativa de sonoridades, experimentação musical e sound design. Uma oficina que estimula a criatividade sonora e a compreensão de novas possibilidades acústicas.',
        'Mergulhe no universo dos sons, experimentando diferentes instrumentos, técnicas de síntese e criação sonora em um espaço colaborativo e inovador.'
      ],
      imagens: [
        { src: '../assets/img/atividades/oficina-som-azul-capa.webp', alt: 'Identidade visual da Oficina Som Azul' },
        { src: '../assets/img/atividades/oficina-som-azul-01.webp', alt: 'Participantes durante a Oficina Som Azul' }
      ]
    },
    4: {
      tipo: 'Oficina',
      eixo: 'Audiovisual',
      titulo: 'Trilha Sonora do Audiovisual',
      paragrafos: [
        'Técnicas de composição musical e sincronização com vídeo para cinema e web. Aprenda a criar trilhas sonoras profissionais para seus projetos audiovisuais.',
        'Domine o uso de DAWs, técnicas de sincronização, atmosfera sonora e narrativa através da música, preparando você para trabalhos em cinema, publicidade e conteúdo digital.'
      ],
      imagens: [
        { src: '../assets/img/atividades/oficina-trilha-audiovisual-capa.webp', alt: 'Arte da Oficina Trilha Sonora do Audiovisual' },
        { src: '../assets/img/atividades/oficina-trilha-audiovisual-01.webp', alt: 'Atividade prática da Oficina Trilha Sonora do Audiovisual' },
        { src: '../assets/img/atividades/oficina-trilha-audiovisual-02.webp', alt: 'Turma participando da Oficina Trilha Sonora do Audiovisual' },
        { src: '../assets/img/atividades/oficina-trilha-audiovisual-03.webp', alt: 'Registro da Oficina Trilha Sonora do Audiovisual' }
      ]
    },
    5: {
      tipo: 'Oficina',
      eixo: 'Fundamentos musicais',
      titulo: 'Percepção Musical',
      paragrafos: [
        'Desenvolvimento de escuta ativa, análise e compreensão aprofundada da música. Oficina fundamental para músicos e interessados em aprofundar conhecimento musical.',
        'Treine sua audição, identifique elementos musicais, compreenda estruturas harmônicas e aprenda a apreciar música de forma crítica e consciente.'
      ],
      imagens: [
        { src: '../assets/img/atividades/oficina-percepcao-musical-capa.webp', alt: 'Encontro da Oficina Percepção Musical' },
        { src: '../assets/img/atividades/oficina-percepcao-musical-01.webp', alt: 'Exercícios de escuta na Oficina Percepção Musical' },
        { src: '../assets/img/atividades/oficina-percepcao-musical-02.webp', alt: 'Participantes na Oficina Percepção Musical' }
      ]
    },
    6: {
      tipo: 'Workshop',
      eixo: 'Literatura e música',
      titulo: 'Cordel, Rima e Ritmo',
      paragrafos: [
        'Integração da tradição oral sertaneja com expressões musicais contemporâneas. Workshop que une literatura de cordel com ritmos e produções musicais modernas.',
        'Descubra como a tradição da poesia de cordel pode dialogar com a música contemporânea, criando novas formas de expressão artística que respeitam a herança cultural.'
      ],
      imagens: [
        { src: '../assets/img/atividades/workshop-cordel-rima-capa.webp', alt: 'Workshop Cordel, Rima e Ritmo com participantes' },
        { src: '../assets/img/atividades/workshop-cordel-rima-01.webp', alt: 'Prática poética no Workshop Cordel, Rima e Ritmo' },
        { src: '../assets/img/atividades/workshop-cordel-rima-02.webp', alt: 'Roda de leitura e ritmo no Workshop Cordel, Rima e Ritmo' }
      ]
    },
    7: {
      tipo: 'Workshop',
      eixo: 'Corpo e musicalidade',
      titulo: 'Música e Movimento',
      paragrafos: [
        'Expressão corporal, coreografia e performance integradas com criação musical. Workshop que explora a conexão entre corpo e musicalidade.',
        'Libere seu corpo através da música, aprenda técnicas de coreografia, desenvolva presença cênica e entenda como movimento e som trabalham juntos para criar performances memoráveis.'
      ],
      imagens: [
        { src: '../assets/img/atividades/workshop-musica-movimento-01.webp', alt: 'Prática corporal no Workshop Música e Movimento' },
        { src: '../assets/img/atividades/workshop-musica-movimento-02.webp', alt: 'Dinâmica em grupo no Workshop Música e Movimento' },
        { src: '../assets/img/atividades/workshop-musica-movimento-03.webp', alt: 'Expressão cênica no Workshop Música e Movimento' },
        { src: '../assets/img/atividades/workshop-musica-movimento-04.webp', alt: 'Encerramento do Workshop Música e Movimento' }
      ]
    },
    8: {
      tipo: 'Oficina',
      eixo: 'Acessibilidade',
      titulo: 'No Ritmo das Libras',
      paragrafos: [
        'Inclusão e acessibilidade em eventos culturais através da Língua Brasileira de Sinais. Oficina importante para garantir acesso a eventos culturais por pessoas surdas.',
        'Aprenda sobre acessibilidade em eventos culturais, técnicas de interpretação em Libras e como criar espaços verdadeiramente inclusivos onde todos possam participar plenamente.'
      ],
      imagens: [],
      notaFotos: '[PREENCHER] Enviar as fotos oficiais da Oficina No Ritmo das Libras (a pasta anterior continha duplicatas da oficina Música e Movimento).'
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    var modal = document.getElementById('atividade-modal');
    if (!modal) return;

    var titleEl = document.getElementById('atividade-modal-title');
    var metaEl = document.getElementById('atividade-modal-meta');
    var textEl = document.getElementById('atividade-modal-text');
    var galleryEl = document.getElementById('atividade-modal-gallery');
    var closeBtn = modal.querySelector('.modal__close');
    var lastFocused = null;

    function openAtividade(id) {
      var data = ATIVIDADES[id];
      if (!data) return;

      lastFocused = document.activeElement;
      titleEl.textContent = data.titulo;
      metaEl.textContent = data.tipo + ' • ' + data.eixo;

      textEl.innerHTML = '';
      data.paragrafos.forEach(function (p) {
        var pEl = document.createElement('p');
        pEl.textContent = p;
        textEl.appendChild(pEl);
      });

      galleryEl.innerHTML = '';
      if (data.imagens.length) {
        data.imagens.forEach(function (img) {
          var imgEl = document.createElement('img');
          imgEl.src = img.src;
          imgEl.alt = img.alt;
          imgEl.loading = 'lazy';
          imgEl.decoding = 'async';
          galleryEl.appendChild(imgEl);
        });
      } else if (data.notaFotos) {
        var note = document.createElement('p');
        note.className = 'placeholder-note';
        note.textContent = data.notaFotos;
        galleryEl.appendChild(note);
      }

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeAtividade() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    document.querySelectorAll('[data-atividade-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openAtividade(btn.getAttribute('data-atividade-open'));
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeAtividade);
    }

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeAtividade();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeAtividade();
      }
    });
  });
})();
