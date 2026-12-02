/* ==========================================================================
   CONTACT.JS — Validação acessível e envio do formulário de contato
   ========================================================================== */
(function () {
  'use strict';

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var statusBox = document.getElementById('form-status');
    var submitBtn = form.querySelector('button[type="submit"]');
    var defaultBtnText = submitBtn ? submitBtn.textContent : 'Enviar mensagem';

    function setFieldError(input, message) {
      var errorEl = document.getElementById(input.id + '-error');
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        if (errorEl) errorEl.textContent = message;
      } else {
        input.removeAttribute('aria-invalid');
        if (errorEl) errorEl.textContent = '';
      }
    }

    function showStatus(type, message) {
      if (!statusBox) return;
      statusBox.textContent = message;
      statusBox.className = 'form__status is-visible form__status--' + type;
      statusBox.setAttribute('role', type === 'error' ? 'alert' : 'status');
    }

    function validate() {
      var nameInput = form.querySelector('#contact-name');
      var emailInput = form.querySelector('#contact-email');
      var subjectInput = form.querySelector('#contact-subject');
      var messageInput = form.querySelector('#contact-message');

      var valid = true;
      var firstInvalid = null;

      if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
        setFieldError(nameInput, 'Informe seu nome completo.');
        valid = false;
        firstInvalid = firstInvalid || nameInput;
      } else {
        setFieldError(nameInput, '');
      }

      if (!EMAIL_RE.test(emailInput.value.trim())) {
        setFieldError(emailInput, 'Informe um endereço de e-mail válido.');
        valid = false;
        firstInvalid = firstInvalid || emailInput;
      } else {
        setFieldError(emailInput, '');
      }

      if (!subjectInput.value.trim() || subjectInput.value.trim().length < 3) {
        setFieldError(subjectInput, 'Informe o assunto da mensagem.');
        valid = false;
        firstInvalid = firstInvalid || subjectInput;
      } else {
        setFieldError(subjectInput, '');
      }

      if (!messageInput.value.trim() || messageInput.value.trim().length < 10) {
        setFieldError(messageInput, 'Escreva uma mensagem com pelo menos 10 caracteres.');
        valid = false;
        firstInvalid = firstInvalid || messageInput;
      } else {
        setFieldError(messageInput, '');
      }

      if (firstInvalid) firstInvalid.focus();
      return valid;
    }

    form.querySelectorAll('input, textarea').forEach(function (field) {
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') {
          setFieldError(field, '');
        }
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!validate()) return;

      // Proteção antispam simples (honeypot)
      var honey = form.querySelector('input[name="_gotcha"]');
      if (honey && honey.value.trim() !== '') {
        form.reset();
        showStatus('success', 'Mensagem enviada com sucesso! Responderemos em breve.');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
      }

      fetch(form.action, {
        method: form.method || 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
          if (response.ok) {
            form.reset();
            showStatus('success', 'Mensagem enviada com sucesso! Obrigado pelo contato com a Associação Cultural Sertão na Arte.');
          } else {
            showStatus('error', 'Não foi possível enviar sua mensagem agora. Você também pode escrever para sertaonaarte@gmail.com.');
          }
        })
        .catch(function () {
          showStatus('error', 'Falha de conexão ao enviar o formulário. Tente novamente ou envie para sertaonaarte@gmail.com.');
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = defaultBtnText;
          }
        });
    });
  });
})();
