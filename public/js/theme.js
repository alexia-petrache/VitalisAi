/* ── VitalisAI theme toggle ── */
(function () {
    var KEY  = 'vitalis_theme';
    var root = document.documentElement;
    root.setAttribute('data-theme', localStorage.getItem(KEY) || 'dark');

    document.addEventListener('DOMContentLoaded', function () {
        var btn = document.getElementById('themeToggle');
        if (!btn) return;
        btn.addEventListener('click', function () {
            var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            root.setAttribute('data-theme', next);
            localStorage.setItem(KEY, next);
        });
    });
})();
