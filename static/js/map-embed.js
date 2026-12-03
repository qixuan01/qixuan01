/* ==========================================================================
   Qixuan · inline map stage
   Turns any [data-map-stage] block into a smooth, full-viewport map
   experience without reloading the iframe or leaving the page.
   ========================================================================== */
(function () {
  'use strict';

  var stages = Array.prototype.slice.call(document.querySelectorAll('[data-map-stage]'));
  if (!stages.length) {
    return;
  }

  var active = null;
  var lastFocus = null;
  var lockedScrollY = 0;

  function post(stage, message) {
    var frame = stage.querySelector('iframe');
    if (!frame || !frame.contentWindow) {
      return;
    }
    try {
      frame.contentWindow.postMessage(message, window.location.origin);
    } catch (err) {
      /* cross-origin or sandboxed iframe: ignore */
    }
  }

  function setExpanded(stage, expanded) {
    stage.querySelectorAll('[data-map-expand]').forEach(function (btn) {
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });
  }

  function lockScroll() {
    lockedScrollY = window.scrollY || window.pageYOffset || 0;
    var gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.classList.add('qs-map-lock');
    document.body.style.top = '-' + lockedScrollY + 'px';
    if (gap > 0) {
      document.body.style.paddingRight = gap + 'px';
    }
  }

  function unlockScroll() {
    document.body.classList.remove('qs-map-lock');
    document.body.style.top = '';
    document.body.style.paddingRight = '';
    window.scrollTo(0, lockedScrollY);
  }

  function openStage(stage) {
    if (active === stage) {
      return;
    }
    if (active) {
      closeStage(true);
    }

    active = stage;
    lastFocus = document.activeElement;
    lockScroll();
    stage.classList.add('is-expanded');
    setExpanded(stage, true);
    post(stage, { type: 'qs-map:expand' });

    var target = stage.querySelector('[data-map-close]');
    if (target) {
      window.setTimeout(function () {
        try {
          target.focus({ preventScroll: true });
        } catch (err) {
          target.focus();
        }
      }, 60);
    }
  }

  function closeStage(silent) {
    if (!active) {
      return;
    }
    var stage = active;
    active = null;
    stage.classList.remove('is-expanded');
    setExpanded(stage, false);
    post(stage, { type: 'qs-map:collapse' });
    unlockScroll();

    if (!silent && lastFocus && typeof lastFocus.focus === 'function') {
      try {
        lastFocus.focus({ preventScroll: true });
      } catch (err) {
        lastFocus.focus();
      }
    }
    lastFocus = null;
  }

  stages.forEach(function (stage) {
    var frame = stage.querySelector('iframe');
    var shell = stage.querySelector('.qs-map-shell');

    if (frame && shell) {
      var markLoaded = function () {
        shell.classList.add('is-loaded');
      };
      frame.addEventListener('load', markLoaded);
      if (frame.contentDocument && frame.contentDocument.readyState === 'complete') {
        markLoaded();
      }
      // Safety net so the skeleton never stays forever.
      window.setTimeout(markLoaded, 8000);
    }

    stage.querySelectorAll('[data-map-expand]').forEach(function (btn) {
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function () {
        openStage(stage);
      });
    });

    stage.querySelectorAll('[data-map-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeStage();
      });
    });
  });

  window.addEventListener('message', function (event) {
    if (event.origin !== window.location.origin) {
      return;
    }
    var data = event.data || {};
    if (data.type === 'qs-map:request-close' && active) {
      closeStage();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (!active) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeStage();
      return;
    }
    if (event.key !== 'Tab') {
      return;
    }

    var focusable = active.querySelectorAll(
      'a[href], button:not([disabled]), iframe, input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable.length) {
      return;
    }
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
