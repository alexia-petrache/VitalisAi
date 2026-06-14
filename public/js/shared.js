/* shared.js — auth, logout, toast helpers used across all app pages */
(function () {

    /* redirect to login if no token */
    window.authGuard = function () {
        if (!localStorage.getItem('vitalis_token')) {
            window.location.replace('/autentificare');
        }
    };

    /* show adminLink if JWT payload contains ADMIN role */
    window.checkAdminLink = function () {
        const token = localStorage.getItem('vitalis_token');
        if (!token) return;
        try {
            const pl = JSON.parse(atob(token.split('.')[1]));
            const el = document.getElementById('adminLink');
            if (el && pl.role === 'ADMIN') el.hidden = false;
        } catch { /* ignore malformed token */ }
    };

    /* clear tokens and go to login */
    window.logout = function () {
        localStorage.removeItem('vitalis_token');
        localStorage.removeItem('vitalis_user');
        window.location.href = '/autentificare';
    };

    /* toast notification */
    let _toastTimer;
    window.showToast = function (msg, type) {
        const t = document.getElementById('toast');
        if (!t) return;
        t.textContent = msg;
        t.className = 'toast show' + (type ? ' ' + type : '');
        clearTimeout(_toastTimer);
        _toastTimer = setTimeout(() => t.classList.remove('show'), 3400);
    };

    /* every feature page, single source of truth for nav + footer */
    const NAV_LINKS = [
        ['dashboard', 'Acasă', '/panou'],
        ['food-journal', 'Jurnal', '/jurnal-alimentar'],
        ['physical-activity', 'Activitate', '/activitate-fizica'],
        ['goals-progress', 'Obiective', '/obiective'],
        ['forum', 'Forum', '/forum'],
        ['chat', 'Mesaje', '/mesaje'],
        ['ai-assistant', 'Asistent AI', '/asistent-ai'],
        ['medical-platform', 'Medical', '/platforma-medicala'],
    ];

    /* consistent app top nav — inject into <div id="vNav"> and mark the active link.
       single source of truth so every app page has the same navbar. */
    window.renderTopnav = function (active) {
        const mount = document.getElementById('vNav');
        if (!mount) return;

        // desktop links (full row at xl+)
        const deskLinks = NAV_LINKS.map(function (l) {
            const act = l[0] === active ? ' bg-primary-soft text-primary-ink' : '';
            return '<a href="' + l[2] + '" class="ui-btn-ghost ui-btn-sm no-underline' + act + '">' + l[1] + '</a>';
        }).join('');

        // mobile panel links (stacked, shown via hamburger below xl)
        const mobLinks = NAV_LINKS.map(function (l) {
            const act = l[0] === active ? ' bg-primary-soft text-primary-ink' : ' text-ink';
            return '<a href="' + l[2] + '" class="block px-3 py-2 rounded-md text-sm font-medium no-underline hover:bg-muddywhite' + act + '">' + l[1] + '</a>';
        }).join('');

        const adminAct = active === 'admin' ? ' bg-primary-soft' : '';

        mount.outerHTML =
            '<nav class="sticky top-0 z-40 h-16 flex items-center justify-between gap-3 px-4 md:px-8 bg-cream/85 backdrop-blur-xl border-b border-line">' +
                '<a href="/panou" class="font-bricolage text-xl text-ink no-underline tracking-tight shrink-0">Vitalis<span class="text-primary-ink">AI</span></a>' +
                // desktop link row
                '<div class="hidden xl:flex items-center gap-0.5 flex-1 justify-center">' + deskLinks + '</div>' +
                '<div class="flex items-center gap-2 shrink-0">' +
                    // account dropdown (avatar + name + chevron)
                    '<div class="relative">' +
                        '<button id="acctBtn" type="button" aria-haspopup="true" aria-expanded="false" class="flex items-center gap-2 pl-1.5 pr-2 py-1 bg-white border border-line rounded-md hover:bg-muddywhite transition-colors">' +
                            '<span id="userAvatar" class="w-7 h-7 rounded-md bg-primary flex items-center justify-center text-xs font-semibold text-ink shrink-0">—</span>' +
                            '<span id="userNameNav" class="text-sm font-medium hidden sm:block max-w-32 truncate">…</span>' +
                            '<svg class="w-4 h-4 text-mid-gray shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>' +
                        '</button>' +
                        '<div id="acctMenu" class="hidden absolute right-0 mt-2 w-48 bg-white border border-line rounded-md shadow-lg p-1 z-50">' +
                            '<a href="/profil" class="block px-3 py-2 rounded-md text-sm no-underline text-ink hover:bg-muddywhite' + (active === 'profile' ? ' bg-primary-soft text-primary-ink' : '') + '">Profil</a>' +
                            '<a href="/cont" class="block px-3 py-2 rounded-md text-sm no-underline text-ink hover:bg-muddywhite' + (active === 'account' ? ' bg-primary-soft text-primary-ink' : '') + '">Setări cont</a>' +
                            '<a href="/administrare" id="adminLink" hidden class="block px-3 py-2 rounded-md text-sm no-underline text-primary-ink hover:bg-muddywhite' + adminAct + '">Admin</a>' +
                            '<hr class="my-1 border-line">' +
                            '<button id="logoutBtn" type="button" class="w-full text-left px-3 py-2 rounded-md text-sm text-danger hover:bg-danger-soft">Deconectare</button>' +
                        '</div>' +
                    '</div>' +
                    // hamburger (below xl)
                    '<button id="navMenuBtn" type="button" aria-label="Meniu" aria-expanded="false" class="xl:hidden ui-btn-ghost ui-btn-icon">' +
                        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
                    '</button>' +
                '</div>' +
                // mobile dropdown panel
                '<div id="navMobilePanel" class="hidden xl:hidden absolute left-0 right-0 top-16 bg-cream border-b border-line shadow-lg px-4 py-3 flex flex-col gap-0.5 z-40">' + mobLinks + '</div>' +
            '</nav>';

        const u = JSON.parse(localStorage.getItem('vitalis_user') || '{}');
        const name = u.fullName || u.full_name || '';
        const av = document.getElementById('userAvatar'), nm = document.getElementById('userNameNav');
        if (av) av.textContent = name ? name.split(' ').map(function (p) { return p[0]; }).join('').toUpperCase().slice(0, 2) : '?';
        if (nm) nm.textContent = name || '—';
        if (window.checkAdminLink) window.checkAdminLink();

        // logout
        const lo = document.getElementById('logoutBtn');
        if (lo) lo.addEventListener('click', window.logout);

        // account dropdown toggle
        const acctBtn = document.getElementById('acctBtn');
        const acctMenu = document.getElementById('acctMenu');
        if (acctBtn && acctMenu) {
            acctBtn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                const open = !acctMenu.classList.contains('hidden');
                closeNavMenus();
                if (!open) { acctMenu.classList.remove('hidden'); acctBtn.setAttribute('aria-expanded', 'true'); }
            });
        }
        // hamburger toggle
        const menuBtn = document.getElementById('navMenuBtn');
        const panel = document.getElementById('navMobilePanel');
        if (menuBtn && panel) {
            menuBtn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                const open = !panel.classList.contains('hidden');
                closeNavMenus();
                if (!open) { panel.classList.remove('hidden'); menuBtn.setAttribute('aria-expanded', 'true'); }
            });
        }
    };

    function closeNavMenus() {
        const acctMenu = document.getElementById('acctMenu');
        const acctBtn = document.getElementById('acctBtn');
        const panel = document.getElementById('navMobilePanel');
        const menuBtn = document.getElementById('navMenuBtn');
        if (acctMenu) acctMenu.classList.add('hidden');
        if (acctBtn) acctBtn.setAttribute('aria-expanded', 'false');
        if (panel) panel.classList.add('hidden');
        if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    }
    document.addEventListener('click', closeNavMenus);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNavMenus(); });

    /* consistent app footer — replaces <div id="vFooter"> if present, else
       auto-appended to <body> on app pages (skips landing/login/register). */
    window.renderFooter = function () {
        if (document.querySelector('[data-vfooter]')) return;
        const isAdmin = (function () {
            const t = localStorage.getItem('vitalis_token');
            if (!t) return false;
            try { return JSON.parse(atob(t.split('.')[1])).role === 'ADMIN'; } catch (e) { return false; }
        })();
        const col = function (title, items) {
            return '<div><h4 class="font-semibold text-ink text-sm mb-3">' + title + '</h4>' +
                '<ul class="flex flex-col gap-2 text-sm">' + items.map(function (i) {
                    return '<li><a href="' + i[1] + '" class="text-mid-gray hover:text-primary-ink transition-colors no-underline">' + i[0] + '</a></li>';
                }).join('') + '</ul></div>';
        };
        const year = new Date().getFullYear();
        const adminItem = isAdmin ? [['Administrare', '/administrare']] : [];
        const html =
            '<footer data-vfooter class="mt-16 border-t border-line bg-cream">' +
                '<div class="max-w-7xl mx-auto px-4 md:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">' +
                    '<div class="col-span-2 md:col-span-1">' +
                        '<div class="font-bricolage text-xl text-ink mb-2">Vitalis<span class="text-primary-ink">AI</span></div>' +
                        '<p class="text-sm text-mid-gray leading-relaxed">Nutriție și sănătate inteligentă. Toate datele tale, un singur cont.</p>' +
                    '</div>' +
                    col('Aplicație', [['Acasă', '/panou'], ['Jurnal alimentar', '/jurnal-alimentar'], ['Activitate fizică', '/activitate-fizica'], ['Obiective & progres', '/obiective']]) +
                    col('Comunitate & AI', [['Forum', '/forum'], ['Mesaje', '/mesaje'], ['Asistent AI', '/asistent-ai'], ['Platformă medicală', '/platforma-medicala']]) +
                    col('Cont', [['Profil', '/profil'], ['Setări cont', '/cont']].concat(adminItem)) +
                '</div>' +
                '<div class="max-w-7xl mx-auto px-4 md:px-8 py-5 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-mid-gray">' +
                    '<span>&copy; ' + year + ' VitalisAI — Proiect de licență, Tehnici Web.</span>' +
                    '<a href="/panou" class="hover:text-primary-ink transition-colors no-underline">Înapoi la dashboard</a>' +
                '</div>' +
            '</footer>';

        const mount = document.getElementById('vFooter');
        if (mount) { mount.outerHTML = html; }
        else { document.body.insertAdjacentHTML('beforeend', html); }
    };

    /* ── custom select: upgrade <select data-ui> into a shadcn-style listbox ──
       the native <select> stays in the DOM (sr-only) so form submission and
       reading `select.value` keep working exactly as before. */
    const CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    const TICK = '<svg class="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

    let _openSelect = null;
    function closeOpenSelect() {
        if (!_openSelect) return;
        _openSelect.menu.classList.add('hidden');
        _openSelect.trigger.setAttribute('aria-expanded', 'false');
        _openSelect = null;
    }
    document.addEventListener('click', closeOpenSelect);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeOpenSelect(); });

    function buildSelect(native) {
        if (native.dataset.uiReady) return;
        native.dataset.uiReady = '1';

        const wrap = document.createElement('div');
        wrap.className = 'relative';
        native.parentNode.insertBefore(wrap, native);
        wrap.appendChild(native);
        native.classList.add('sr-only');
        native.tabIndex = -1;
        native.setAttribute('aria-hidden', 'true');

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'ui-select-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.disabled = native.disabled;
        trigger.innerHTML = '<span class="label truncate"></span>' + CHEV;

        const menu = document.createElement('div');
        menu.className = 'ui-select-menu hidden';
        menu.setAttribute('role', 'listbox');

        wrap.appendChild(trigger);
        wrap.appendChild(menu);
        const labelEl = trigger.querySelector('.label');

        function placeholderText() {
            if (native.dataset.placeholder) return native.dataset.placeholder;
            const empty = native.querySelector('option[value=""]');
            return empty ? empty.textContent : 'Selectează';
        }
        function syncLabel() {
            const opt = native.selectedOptions[0];
            const isEmpty = !opt || opt.value === '';
            labelEl.textContent = isEmpty ? placeholderText() : opt.textContent;
            labelEl.classList.toggle('ui-select-placeholder', isEmpty);
        }
        function row(o) {
            const r = document.createElement('div');
            r.className = 'ui-select-option';
            r.setAttribute('role', 'option');
            r.dataset.value = o.value;
            r.setAttribute('aria-selected', String(o.value === native.value));
            r.innerHTML = '<span class="truncate"></span>' + TICK;
            r.querySelector('span').textContent = o.textContent;
            r.addEventListener('click', function (ev) {
                ev.stopPropagation();
                native.value = o.value;
                native.dispatchEvent(new Event('change', { bubbles: true }));
                syncLabel();
                menu.querySelectorAll('.ui-select-option').forEach(function (x) {
                    x.setAttribute('aria-selected', String(x.dataset.value === native.value));
                });
                closeOpenSelect();
            });
            return r;
        }
        function render() {
            menu.innerHTML = '';
            Array.from(native.children).forEach(function (node) {
                if (node.tagName === 'OPTGROUP') {
                    const h = document.createElement('div');
                    h.className = 'px-2.5 pt-2 pb-1 text-xs font-medium text-mid-gray';
                    h.textContent = node.label;
                    menu.appendChild(h);
                    Array.from(node.children).forEach(function (o) { menu.appendChild(row(o)); });
                } else if (node.tagName === 'OPTION') {
                    menu.appendChild(row(node));
                }
            });
        }

        trigger.addEventListener('click', function (ev) {
            ev.stopPropagation();
            const isOpen = _openSelect && _openSelect.menu === menu;
            closeOpenSelect();
            if (!isOpen && !native.disabled) {
                render();
                menu.classList.remove('hidden');
                trigger.setAttribute('aria-expanded', 'true');
                _openSelect = { menu: menu, trigger: trigger };
            }
        });
        // re-sync if a page updates the value programmatically and fires change
        native.addEventListener('change', syncLabel);
        syncLabel();
    }

    window.enhanceSelects = function (root) {
        (root || document).querySelectorAll('select[data-ui]').forEach(buildSelect);
    };

    /* switches: button.ui-switch toggles aria-checked (skip [data-manual]) */
    document.addEventListener('click', function (e) {
        const sw = e.target.closest('.ui-switch');
        if (!sw || sw.disabled || sw.hasAttribute('data-manual')) return;
        sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
        sw.dispatchEvent(new Event('change', { bubbles: true }));
    });

    /* wire logout buttons + enhance controls automatically on load.
       also auto-inject the shared footer on app pages (not landing/auth). */
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('#logoutBtn, #logoutAllBtn').forEach(function (btn) {
            btn.addEventListener('click', window.logout);
        });
        window.enhanceSelects();
        const noFooter = ['/', '/autentificare', '/inregistrare'];
        if (noFooter.indexOf(window.location.pathname) === -1) window.renderFooter();
    });

})();
