/* ==========================================================================
   YOUTUBE-FACADE.JS — Carrega o player do YouTube somente após clique
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var facades = document.querySelectorAll('.yt-facade[data-video-id]');
    facades.forEach(function (box) {
      var videoId = box.getAttribute('data-video-id');
      var title = box.getAttribute('data-video-title') || 'Vídeo da Associação Cultural Sertão na Arte';
      var trigger = box.querySelector('.yt-facade__trigger');
      if (!videoId || !trigger) return;

      trigger.addEventListener('click', function () {
        var iframe = document.createElement('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) + '?autoplay=1&rel=0';
        iframe.title = title;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allowFullscreen = true;
        box.innerHTML = '';
        box.appendChild(iframe);
      });
    });
  });
})();
