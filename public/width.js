// Page width: about half the window (--width-page in tokens.css) until the visitor picks another
// share of the window with the slider; the choice is kept in localStorage. Loaded as a blocking
// file in <head>, like theme.js, so the width is set before the first paint. Setting a style from
// a script is allowed by the CSP; a style="" attribute in the HTML is not.
(function () {
  var KEY = 'page-width';
  var MIN_PX = 640;
  var MAX = 90;
  var root = document.documentElement;

  function read() {
    try {
      var value = Number(localStorage.getItem(KEY));
      return value > 0 && value <= MAX ? value : null;
    } catch (e) {
      return null;
    }
  }

  function save(share) {
    try {
      if (share === null) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, String(share));
    } catch (e) {
      /* storage blocked: the choice lasts for this page only */
    }
  }

  function apply(share) {
    if (share === null) root.style.removeProperty('--width-page');
    else root.style.setProperty('--width-page', 'max(' + MIN_PX + 'px, ' + share + 'vw)');
  }

  apply(read());

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.querySelector('[data-width-toggle]');
    var panel = document.querySelector('[data-width-panel]');
    if (!button || !panel || !('popover' in panel)) return;
    var slider = panel.querySelector('input');
    var output = panel.querySelector('output');
    var reset = panel.querySelector('button');
    var page = document.getElementById('main');

    /** Show the width the page has now, whether it was picked or is the default. */
    function sync() {
      slider.min = String(Math.min(MAX, Math.ceil((MIN_PX / window.innerWidth) * 100)));
      slider.value = String(Math.round((page.offsetWidth / window.innerWidth) * 100));
      label();
    }

    function label() {
      output.textContent = slider.value + '%';
      slider.setAttribute('aria-valuetext', slider.value + '% of the window');
    }

    button.hidden = false;

    // The panel is placed once, on opening. If it followed the button, it would slide out from
    // under the pointer as the page grows.
    panel.addEventListener('beforetoggle', function (event) {
      if (event.newState !== 'open') return;
      var box = button.getBoundingClientRect();
      panel.style.top = box.bottom + 4 + 'px';
      panel.style.right = root.clientWidth - box.right + 'px';
      sync();
    });

    slider.addEventListener('input', function () {
      var share = Number(slider.value);
      apply(share);
      save(share);
      label();
    });

    reset.addEventListener('click', function () {
      apply(null);
      save(null);
      sync();
    });
  });
})();
