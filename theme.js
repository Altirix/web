// Theme: follows the system until the visitor picks one; the choice is kept in localStorage.
// Loaded as a blocking file in <head> (not inline: the CSP has no 'unsafe-inline'), so the
// theme is set before the first paint. The toggle cycles system -> light -> dark.
(function () {
  var KEY = 'theme';
  var ORDER = ['system', 'light', 'dark'];
  var root = document.documentElement;

  function read() {
    try {
      var value = localStorage.getItem(KEY);
      return value === 'light' || value === 'dark' ? value : 'system';
    } catch (e) {
      return 'system';
    }
  }

  function apply(theme) {
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    var button = document.querySelector('[data-theme-toggle]');
    if (button) {
      button.setAttribute('data-current', theme);
      button.setAttribute('aria-label', 'Theme: ' + theme + '. Change theme');
      var label = button.querySelector('[data-theme-label]');
      if (label) label.textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
    }
  }

  apply(read());

  document.addEventListener('DOMContentLoaded', function () {
    apply(read());
    var button = document.querySelector('[data-theme-toggle]');
    if (!button) return;
    button.hidden = false;
    button.addEventListener('click', function () {
      var next = ORDER[(ORDER.indexOf(read()) + 1) % ORDER.length];
      try {
        if (next === 'system') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, next);
      } catch (e) {
        /* storage blocked: the choice lasts for this page only */
      }
      apply(next);
    });
  });
})();
