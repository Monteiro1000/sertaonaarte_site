/* ==========================================================================
   NOTICIAS.JS — Seção de Cobertura / Matérias + Modal Editorial Acessível
   Suporta deep-link (?materia=<slug>) e compartilhamento direto do artigo.
   ========================================================================== */
(function () {
  'use strict';

  var ARTICLES = [
    {
      slug: 'abertura-sexta-25-anos',
      tag: 'Cobertura • 25 Anos',
      title: 'Rock Sertão 25 anos abre programação nesta sexta-feira com acessibilidade, arte, cultura geek e música em Glória',
      subtitle: 'Com entrada gratuita na Praça de Eventos, primeiro dia da edição histórica une inclusão, exposições artesanais, oficinas infantis, games retrôs e shows noturnos.',
      authorCard: 'Por Marta Olívia Santos (Jornalista)',
      authorModal: 'Por Marta Olívia Santos',
      date: '11 de dezembro de 2026',
      cover: {
        // Fácil substituição: altere apenas o caminho abaixo se desejar trocar a foto de capa
        src: 'assets/img/noticias/abertura-sexta-2026/capa-glicelia-acessibilidade.webp',
        alt: 'Glicélia Andrade com microfone na Praça de Eventos durante a abertura do Rock Sertão 25 Anos, ao lado de bailarinas cadeirantes e equipe do festival',
        caption: 'Glicélia Andrade, coordenadora do Pontão de Cultura Albertina Brasil de Acessibilidade e Equidade, durante a abertura da programação na Praça de Eventos.',
        width: 1200,
        height: 675,
      },
      blocks: [
        {
          type: 'p',
          text: 'O Festival Rock Sertão dá início nesta sexta-feira, 11, às comemorações pelos seus 25 anos de história em Nossa Senhora da Glória, no Alto Sertão sergipano. Realizado na Praça de Eventos com acesso totalmente gratuito, o primeiro dia da edição aposta na democratização cultural e na valorização dos talentos locais, reunindo atividades sensório-motoras, exposições, cultura pop, dança e música ao vivo.',
        },
        {
          type: 'p',
          text: 'Um dos pilares desta edição é a inclusão e o protagonismo da produção artística do município e de toda a região. Segundo Glicélia Andrade, assistente social e coordenadora do Pontão de Cultura Albertina Brasil de Acessibilidade e Equidade, o festival cumpre um papel fundamental ao abrir espaço para diferentes expressões.',
        },
        {
          type: 'quote',
          text: '“O foco da iniciativa é valorizar os artistas do alto sertão sergipano, dando visibilidade à arte produzida por pessoas com deficiência — tanto andantes quanto cadeirantes —, além de integrar alunos da rede pública de ensino às vivências culturais do evento.”',
          cite: 'Glicélia Andrade — Coordenadora do Pontão de Cultura Albertina Brasil de Acessibilidade e Equidade',
        },
        {
          type: 'h3',
          text: 'Criatividade infantil e cultura geek',
        },
        {
          type: 'p',
          text: 'A estrutura foi pensada para acolher famílias e entusiastas também da cultura pop. No Espaço Rock Kids, o público infantil conta com atividades sensório-motoras, jogos, brincadeiras com monitores e pintura.',
        },
        {
          type: 'figure',
          src: 'assets/img/noticias/abertura-sexta-2026/jessiane-rock-kids-pintura.webp',
          alt: 'Artista visual Jessiane Machado orientando crianças e familiares durante a oficina de pintura no Espaço Rock Kids',
          caption: 'A artista visual e ilustradora Jessiane Machado conduzindo a oficina de pintura e expressão artística com o público infantil no Pavilhão Criativo.',
          width: 1200,
          height: 675,
          portrait: false,
        },
        {
          type: 'p',
          text: 'À frente das atividades de expressões artísticas, a artista visual e ilustradora Jessiane Machado, que desenvolve esse trabalho desde 2020, destaca o papel da arte no desenvolvimento e na convivência dos pequenos.',
        },
        {
          type: 'quote',
          text: '“A pintura instiga a criatividade. Além dos modelos prontos, eu trouxe a liberdade para cada criança criar, promovendo também a interação social.”',
          cite: 'Jessiane Machado — Artista visual e ilustradora',
        },
        {
          type: 'p',
          text: 'Já para os fãs de tecnologia, nostalgia e universos alternativos, a Arena Sertão Geek reúne estações de fliperamas e games retrôs, além de espaços dedicados a animes, K-pop e desfiles de cosplay.',
        },
        {
          type: 'h3',
          text: 'Espaço para expositores',
        },
        {
          type: 'p',
          text: 'Entre os destaques das exposições culturais do evento está o trabalho do gloriense Aerton Aragão, que há mais de 10 anos se dedica à fabricação de guitarras artesanais. Ele conta que o ofício nasceu de forma curiosa e hoje funciona como refúgio da rotina.',
        },
        {
          type: 'figure',
          src: 'assets/img/noticias/abertura-sexta-2026/aerton-aragao-guitarras.webp',
          alt: 'Artesão gloriense Aerton Aragão exibindo guitarras e contrabaixo artesanais no estande do Rock Sertão 25 Anos',
          caption: 'O artesão Aerton Aragão apresenta suas guitarras e instrumentos fabricados artesanalmente em Nossa Senhora da Glória.',
          width: 900,
          height: 1600,
          portrait: true,
        },
        {
          type: 'quote',
          text: '“Comecei com a vontade de tocar, mas, como não aprendi, passei a fabricar miniaturas e, com o tempo, evoluí para os modelos maiores. Tudo isso por causa da minha paixão pela música e, é lógico, pelo rock.”',
          cite: 'Aerton Aragão — Luthier e expositor gloriense',
        },
        {
          type: 'p',
          text: 'Para o expositor, o espaço no festival representa uma vitrine importante para a cultura local:',
        },
        {
          type: 'quote',
          text: '“Para mim, é como uma terapia, uma fuga do dia a dia da profissão que exerço. Através da exposição na edição de 25 anos do Rock Sertão, consegui dar visibilidade à minha arte, que poucas pessoas conhecem e que é feita aqui em Nossa Senhora da Glória.”',
          cite: 'Aerton Aragão',
        },
        {
          type: 'p',
          text: 'A movimentação cultural começou às 14h no Pavilhão Criativo Maria Barreto, com oficinas de pintura, expressão artística e Libras, seguidas por apresentações de dança ao longo da tarde — incluindo performances de Pérola Beatriz, Contemporâneo Dance Leon, Grupo CAPS Dança e Cia Lizzy Melo. À noite, as atenções se voltam para o Palco Sertão na Arte, onde acontece a solenidade de abertura e os primeiros shows desta edição comemorativa. Confira a programação:',
        },
        {
          type: 'schedule',
          items: [
            { time: '19h', label: 'Abertura oficial do festival' },
            { time: '19h30', label: 'Apresentação da Filarmônica Pe. Manoel Araújo (Ribeirópolis/SE)' },
            { time: '20h20', label: "Show de Alex Sant'Anna" },
            { time: '21h40', label: 'Show da banda Justiça Cega' },
          ],
        },
        {
          type: 'p',
          text: 'A programação continua no sábado com a retomada das atividades culturais temáticas à tarde e shows principais à noite com Angra, Dead Fish, Patrícia Polayne, Aetheria, Ana Bertozzo e Fator RH.',
        },
      ],
    },
  ];

  var modal = null;
  var modalTag = null;
  var modalBody = null;
  var modalClose = null;
  var modalShare = null;
  var activeSlug = null;
  var lastFocused = null;

  function resolvePath(basePath, src) {
    if (/^(https?:|\/)/.test(src)) return src;
    return basePath + src;
  }

  function ensureModal() {
    if (modal) return;

    modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'article-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'article-modal-title');
    modal.setAttribute('aria-hidden', 'true');

    modal.innerHTML =
      '<div class="modal__dialog modal__dialog--article">' +
        '<div class="modal__header">' +
          '<div class="article-modal__header-left">' +
            '<span class="status-badge status-badge--soon" data-article-modal-tag></span>' +
          '</div>' +
          '<div class="article-modal__header-actions">' +
            '<button type="button" class="btn btn--ghost btn--sm" data-article-share>Copiar link</button>' +
            '<button type="button" class="modal__close" data-article-close aria-label="Fechar matéria">' +
              '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="article-modal__body" data-article-modal-body></div>' +
      '</div>';

    document.body.appendChild(modal);

    modalTag = modal.querySelector('[data-article-modal-tag]');
    modalBody = modal.querySelector('[data-article-modal-body]');
    modalClose = modal.querySelector('[data-article-close]');
    modalShare = modal.querySelector('[data-article-share]');

    modalClose.addEventListener('click', closeArticle);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeArticle();
    });

    modalShare.addEventListener('click', function () {
      var shareUrl = window.location.origin + window.location.pathname + '?materia=' + encodeURIComponent(activeSlug || '');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(function () {
          modalShare.textContent = 'Link copiado!';
          window.setTimeout(function () { modalShare.textContent = 'Copiar link'; }, 2200);
        }).catch(function () {
          window.prompt('Copie o link da matéria:', shareUrl);
        });
      } else {
        window.prompt('Copie o link da matéria:', shareUrl);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) {
        closeArticle();
      }
    });
  }

  function buildFigure(figData, basePath) {
    var figure = document.createElement('figure');
    figure.className = 'article-figure' + (figData.portrait ? ' article-figure--portrait' : '');

    var img = document.createElement('img');
    img.src = resolvePath(basePath, figData.src);
    img.alt = figData.alt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    if (figData.width && figData.height) {
      img.width = figData.width;
      img.height = figData.height;
    }
    figure.appendChild(img);

    if (figData.caption) {
      var cap = document.createElement('figcaption');
      cap.className = 'article-figure__caption';
      cap.textContent = figData.caption;
      figure.appendChild(cap);
    }
    return figure;
  }

  function openArticle(article, basePath) {
    ensureModal();
    activeSlug = article.slug;
    lastFocused = document.activeElement;

    modalTag.textContent = article.tag;
    modalShare.textContent = 'Copiar link';
    modalBody.textContent = '';

    var prose = document.createElement('article');
    prose.className = 'article-prose';

    var h2 = document.createElement('h2');
    h2.className = 'article-prose__title';
    h2.id = 'article-modal-title';
    h2.textContent = article.title;
    prose.appendChild(h2);

    var sub = document.createElement('p');
    sub.className = 'article-prose__subtitle';
    sub.textContent = article.subtitle;
    prose.appendChild(sub);

    var byline = document.createElement('div');
    byline.className = 'article-prose__byline';
    var authorSpan = document.createElement('span');
    authorSpan.textContent = article.authorModal + ' (Jornalista)';
    byline.appendChild(authorSpan);
    var dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = '•';
    byline.appendChild(dot);
    var dateSpan = document.createElement('span');
    dateSpan.className = 'article-prose__date';
    dateSpan.textContent = article.date;
    byline.appendChild(dateSpan);
    prose.appendChild(byline);

    if (article.cover && article.cover.src) {
      prose.appendChild(buildFigure(article.cover, basePath));
    }

    article.blocks.forEach(function (block) {
      if (block.type === 'p') {
        var p = document.createElement('p');
        p.textContent = block.text;
        prose.appendChild(p);
      } else if (block.type === 'h3') {
        var h3 = document.createElement('h3');
        h3.className = 'article-prose__heading';
        h3.textContent = block.text;
        prose.appendChild(h3);
      } else if (block.type === 'quote') {
        var bq = document.createElement('blockquote');
        bq.className = 'article-quote';
        var qp = document.createElement('p');
        qp.textContent = block.text;
        bq.appendChild(qp);
        if (block.cite) {
          var cite = document.createElement('cite');
          cite.className = 'article-quote__cite';
          cite.textContent = block.cite;
          bq.appendChild(cite);
        }
        prose.appendChild(bq);
      } else if (block.type === 'figure') {
        prose.appendChild(buildFigure(block, basePath));
      } else if (block.type === 'schedule' && Array.isArray(block.items)) {
        var ul = document.createElement('ul');
        ul.className = 'article-schedule';
        block.items.forEach(function (entry) {
          var li = document.createElement('li');
          var t = document.createElement('span');
          t.className = 'article-schedule__time';
          t.textContent = entry.time;
          li.appendChild(t);
          var lbl = document.createElement('span');
          lbl.textContent = entry.label;
          li.appendChild(lbl);
          ul.appendChild(li);
        });
        prose.appendChild(ul);
      }
    });

    var footer = document.createElement('div');
    footer.className = 'article-modal__footer';
    var credit = document.createElement('span');
    credit.className = 'article-prose__date';
    credit.textContent = 'Cobertura Oficial • Rock Sertão 25 Anos';
    footer.appendChild(credit);

    var closeFooterBtn = document.createElement('button');
    closeFooterBtn.type = 'button';
    closeFooterBtn.className = 'btn btn--secondary btn--sm';
    closeFooterBtn.textContent = 'Fechar matéria';
    closeFooterBtn.addEventListener('click', closeArticle);
    footer.appendChild(closeFooterBtn);
    prose.appendChild(footer);

    modalBody.appendChild(prose);
    modalBody.scrollTop = 0;

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalClose.focus();
  }

  function closeArticle() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  function renderNewsList(container) {
    var basePath = container.getAttribute('data-base-path') || '';
    container.textContent = '';

    ARTICLES.forEach(function (article, index) {
      var card = document.createElement('article');
      card.className = 'news-card' + (index === 0 ? ' news-card--featured' : '');

      var mediaBtn = document.createElement('button');
      mediaBtn.type = 'button';
      mediaBtn.className = 'news-card__media';
      mediaBtn.setAttribute('aria-label', 'Ler matéria completa: ' + article.title);

      var img = document.createElement('img');
      img.src = resolvePath(basePath, article.cover.src);
      img.alt = article.cover.alt;
      img.loading = 'lazy';
      img.decoding = 'async';
      if (article.cover.width && article.cover.height) {
        img.width = article.cover.width;
        img.height = article.cover.height;
      }
      mediaBtn.appendChild(img);

      var tag = document.createElement('span');
      tag.className = 'news-card__tag';
      tag.textContent = article.tag;
      mediaBtn.appendChild(tag);

      mediaBtn.addEventListener('click', function () {
        openArticle(article, basePath);
      });
      card.appendChild(mediaBtn);

      var body = document.createElement('div');
      body.className = 'news-card__body';

      var meta = document.createElement('div');
      meta.className = 'news-card__meta';
      var dateEl = document.createElement('span');
      dateEl.textContent = article.date;
      meta.appendChild(dateEl);
      body.appendChild(meta);

      var h3 = document.createElement('h3');
      h3.className = 'news-card__title';
      var titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'news-card__title-btn';
      titleBtn.textContent = article.title;
      titleBtn.addEventListener('click', function () {
        openArticle(article, basePath);
      });
      h3.appendChild(titleBtn);
      body.appendChild(h3);

      var summary = document.createElement('p');
      summary.className = 'news-card__summary';
      summary.textContent = article.subtitle;
      body.appendChild(summary);

      var byline = document.createElement('p');
      byline.className = 'news-card__byline';
      byline.textContent = article.authorCard;
      body.appendChild(byline);

      var actions = document.createElement('div');
      actions.className = 'news-card__actions';
      var cta = document.createElement('button');
      cta.type = 'button';
      cta.className = 'btn btn--primary btn--sm';
      cta.innerHTML = 'Ler matéria completa <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
      cta.addEventListener('click', function () {
        openArticle(article, basePath);
      });
      actions.appendChild(cta);
      body.appendChild(actions);

      card.appendChild(body);
      container.appendChild(card);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var containers = document.querySelectorAll('[data-news-feed]');
    if (!containers.length) return;

    containers.forEach(renderNewsList);

    // Suporte a deep-link direto (?materia=abertura-sexta-25-anos)
    try {
      var params = new URLSearchParams(window.location.search);
      var slug = params.get('materia');
      if (slug) {
        var found = ARTICLES.find(function (a) { return a.slug === slug; });
        if (found) {
          var basePath = containers[0].getAttribute('data-base-path') || '';
          openArticle(found, basePath);
        }
      }
    } catch (e) {
      // ignora em navegadores sem URLSearchParams
    }
  });
})();
