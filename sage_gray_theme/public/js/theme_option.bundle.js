(function () {
  var STORAGE_KEY = 'sgt_selected_desk_theme';

  function applySgtTheme(raw) {
    var val = String(raw || '').trim().toLowerCase();
    var root = document.documentElement;

    if (val === 'sage gray' || val === 'sage-gray' || val === 'sage_gray') {
      root.removeAttribute('data-stt-theme');
      root.setAttribute('data-sgt-theme', 'sage-gray');
      root.setAttribute('data-theme-mode', 'light');
      root.setAttribute('data-theme', 'light');
      try {
        localStorage.setItem(STORAGE_KEY, 'Sage Gray');
        localStorage.removeItem('stt_selected_desk_theme');
      } catch (e) {}
      return 'Sage Gray';
    }

    root.removeAttribute('data-sgt-theme');
    if (val === 'sage teal' || val === 'sage-teal' || val === 'sage_teal') {
      root.setAttribute('data-stt-theme', 'sage-teal');
      root.setAttribute('data-theme', 'light');
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      return 'Sage Teal';
    }

    root.removeAttribute('data-stt-theme');
    if (val === 'dark') {
      root.setAttribute('data-theme-mode', 'dark');
      root.setAttribute('data-theme', 'dark');
      try { localStorage.setItem(STORAGE_KEY, 'Dark'); } catch (e) {}
      return 'Dark';
    }
    if (val === 'automatic') {
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme-mode', 'automatic');
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
      try { localStorage.setItem(STORAGE_KEY, 'Automatic'); } catch (e) {}
      return 'Automatic';
    }
    if (val === 'light') {
      root.setAttribute('data-theme-mode', 'light');
      root.setAttribute('data-theme', 'light');
      try { localStorage.setItem(STORAGE_KEY, 'Light'); } catch (e) {}
    }
    return 'Light';
  }

  function getSavedTheme() {
    var bootTheme = window.frappe && frappe.boot && frappe.boot.user && frappe.boot.user.desk_theme;
    var lsTheme = null;
    try { lsTheme = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (bootTheme && bootTheme.toLowerCase() !== 'light') return bootTheme;
    if (lsTheme) return lsTheme;
    return bootTheme || 'Light';
  }

  applySgtTheme(getSavedTheme());

  // 1. Desktop ThemeSwitcher Modal Patch
  function patchSwitcher(SwitcherClass) {
    if (!SwitcherClass || SwitcherClass.__sgtPatched) return SwitcherClass;
    SwitcherClass.__sgtPatched = true;

    var origRefresh = SwitcherClass.prototype.refresh;
    SwitcherClass.prototype.refresh = function () {
      if (document.documentElement.getAttribute('data-sgt-theme') === 'sage-gray') {
        this.current_theme = 'sage-gray';
        this.fetch_themes().then(() => {
          this.render();
        });
        return;
      }
      if (origRefresh) return origRefresh.apply(this, arguments);
    };

    var origFetch = SwitcherClass.prototype.fetch_themes;
    SwitcherClass.prototype.fetch_themes = function () {
      var self = this;
      return origFetch.apply(this, arguments).then(function (themes) {
        var list = Array.isArray(themes) ? themes : (self.themes || []);
        var seen = new Set();
        var deduped = [];
        list.forEach(function (t) {
          if (t && t.name && !seen.has(t.name)) {
            seen.add(t.name);
            deduped.push(t);
          }
        });
        if (!seen.has('sage-gray')) {
          deduped.unshift({
            name: 'sage-gray',
            label: __('Sage Gray'),
            info: __('Eye-Cool Mist Sage & Split View Theme'),
          });
        }
        self.themes = deduped;
        return deduped;
      });
    };

    var origToggle = SwitcherClass.prototype.toggle_theme;
    SwitcherClass.prototype.toggle_theme = function (theme) {
      var low = String(theme || '').trim().toLowerCase();
      if (low === 'sage-gray' || low === 'sage gray' || low === 'sage_gray') {
        var dbVal = applySgtTheme('Sage Gray');
        this.current_theme = 'sage-gray';
        if (window.frappe && frappe.boot && frappe.boot.user) {
          frappe.boot.user.desk_theme = dbVal;
        }
        frappe.show_alert(__('Theme Changed to {0}', [dbVal]), 3);
        frappe.xcall('sage_gray_theme.api.switch_theme', { theme: dbVal });
        return;
      }
      document.documentElement.removeAttribute('data-sgt-theme');
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      if (origToggle) return origToggle.apply(this, arguments);
    };

    return SwitcherClass;
  }

  var bootPoller = setInterval(function () {
    if (window.frappe && frappe.ui && frappe.ui.ThemeSwitcher) {
      patchSwitcher(frappe.ui.ThemeSwitcher);
    }
    if (window.frappe && frappe.boot && frappe.boot.user) {
      clearInterval(bootPoller);
      applySgtTheme(getSavedTheme());
      if (frappe.ui && frappe.ui.ThemeSwitcher) {
        patchSwitcher(frappe.ui.ThemeSwitcher);
      }
    }
  }, 50);
  setTimeout(function () { clearInterval(bootPoller); }, 6000);

  if (window.frappe && typeof frappe.ready === 'function') {
    frappe.ready(function () {
      applySgtTheme(getSavedTheme());
    });
  }
    document.addEventListener(
    'click',
    function (e) {
      var card = e.target.closest('[data-theme="sage-gray"]');
      if (!card || !e.target.closest('.theme-grid, .modal-body')) return;

      setTimeout(function () {
        var dbVal = applySgtTheme('Sage Gray');
        if (window.frappe && frappe.boot && frappe.boot.user) {
          frappe.boot.user.desk_theme = dbVal;
        }
        if (window.frappe && frappe.show_alert) {
          frappe.show_alert(__('Theme Changed to {0}', [dbVal]), 3);
        }
        if (window.frappe && frappe.xcall) {
          frappe.xcall('sage_gray_theme.api.switch_theme', { theme: dbVal });
        }
      }, 20);
    },
    true
  );
})();

// 2. Mobile Bottom Sheet ONLY (Excludes desktop [role="dialog"] / .theme-grid)
(function () {
  var injectMobileSageGray = function () {
    document.querySelectorAll('.desk-mobile-sheet, .mobile-nav-sheet').forEach(function (sheet) {
      if (sheet.querySelector('.sgt-mobile-sage-option') || sheet.querySelector('.theme-grid')) return;
      var items = Array.from(sheet.querySelectorAll('a, button, li, div[role="button"], .theme-option'));
      var darkOrAuto = items.find(function (el) {
        var t = (el.textContent || '').trim();
        return t === 'Automatic' || t === 'Dark';
      });
      var hasLight = items.some(function (el) {
        return (el.textContent || '').trim() === 'Light';
      });
      if (!darkOrAuto || !hasLight) return;

      var clone = darkOrAuto.cloneNode(true);
      clone.classList.add('sgt-mobile-sage-option');
      var replaced = false;
      clone.querySelectorAll('*').forEach(function (child) {
        if (!replaced && child.children.length === 0 && child.textContent.trim().length > 0) {
          child.textContent = 'Sage Gray';
          replaced = true;
        }
      });
      if (!replaced) clone.textContent = 'Sage Gray';

      clone.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        document.documentElement.removeAttribute('data-stt-theme');
        document.documentElement.setAttribute('data-sgt-theme', 'sage-gray');
        document.documentElement.setAttribute('data-theme', 'light');
        try {
          localStorage.setItem('sgt_selected_desk_theme', 'Sage Gray');
          localStorage.removeItem('stt_selected_desk_theme');
        } catch (err) {}
        if (window.frappe && frappe.boot && frappe.boot.user) {
          frappe.boot.user.desk_theme = 'Sage Gray';
        }
        if (window.frappe && frappe.show_alert) {
          frappe.show_alert(__('Theme Changed to Sage Gray'), 3);
        }
        if (window.frappe && frappe.xcall) {
          frappe.xcall('sage_gray_theme.api.switch_theme', { theme: 'Sage Gray' });
        }
      });

      darkOrAuto.parentNode.insertBefore(clone, darkOrAuto);
    });
  };

  setInterval(injectMobileSageGray, 800);
})();

// 3. Ensure User Profile Desk Theme <select> & DocType meta include "Sage Gray"
(function () {
  var patchUserDeskThemeSelect = function () {
    if (window.frappe && frappe.meta && frappe.meta.docfield_map && frappe.meta.docfield_map.User && frappe.meta.docfield_map.User.desk_theme) {
      var df = frappe.meta.docfield_map.User.desk_theme;
      if (typeof df.options === 'string' && df.options.indexOf('Sage Gray') === -1) {
        df.options = df.options.trim() + '\nSage Gray';
      } else if (Array.isArray(df.options) && df.options.indexOf('Sage Gray') === -1) {
        df.options.push('Sage Gray');
      }
    }

    document.querySelectorAll('select[data-fieldname="desk_theme"]').forEach(function (sel) {
      if (!Array.from(sel.options).some(function (o) { return o.value === 'Sage Gray'; })) {
        var opt = document.createElement('option');
        opt.value = 'Sage Gray';
        opt.textContent = 'Sage Gray';
        sel.appendChild(opt);
      }
      var cur = (window.frappe && frappe.boot && frappe.boot.user && frappe.boot.user.desk_theme) || localStorage.getItem('sgt_selected_desk_theme');
      if (cur === 'Sage Gray') {
        sel.value = 'Sage Gray';
      }
    });
  };

  patchUserDeskThemeSelect();
  setInterval(patchUserDeskThemeSelect, 500);
})();

// 4. Mobile /desk/profile Page Island & Mobile Menu: Tap-to-Cycle Theme Row (Fires before sage_teal_theme)
(function () {
  var MOBILE_CYCLE = ['Light', 'Dark', 'Automatic', 'Sage Teal', 'Sage Gray'];

  function getCurrentMobileTheme() {
    if (document.documentElement.getAttribute('data-sgt-theme') === 'sage-gray') {
      return 'Sage Gray';
    }
    if (document.documentElement.getAttribute('data-stt-theme') === 'sage-teal') {
      return 'Sage Teal';
    }
    var mode = (document.documentElement.getAttribute('data-theme-mode') || 'light').toLowerCase();
    if (mode === 'dark') return 'Dark';
    if (mode === 'automatic') return 'Automatic';
    return 'Light';
  }

  function applyMobileThemeChoice(choice) {
    var root = document.documentElement;
    if (choice === 'Sage Gray') {
      root.removeAttribute('data-stt-theme');
      root.setAttribute('data-sgt-theme', 'sage-gray');
      root.setAttribute('data-theme', 'light');
      try {
        localStorage.setItem('sgt_selected_desk_theme', 'Sage Gray');
        localStorage.removeItem('stt_selected_desk_theme');
      } catch (e) {}
    } else if (choice === 'Sage Teal') {
      root.removeAttribute('data-sgt-theme');
      root.setAttribute('data-stt-theme', 'sage-teal');
      root.setAttribute('data-theme', 'light');
      try {
        localStorage.setItem('stt_selected_desk_theme', 'Sage Teal');
        localStorage.removeItem('sgt_selected_desk_theme');
      } catch (e) {}
    } else {
      root.removeAttribute('data-sgt-theme');
      root.removeAttribute('data-stt-theme');
      var low = choice.toLowerCase();
      root.setAttribute('data-theme-mode', low);
      if (low === 'automatic') {
        var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
      } else {
        root.setAttribute('data-theme', low);
      }
      try {
        localStorage.setItem('sgt_selected_desk_theme', choice);
        localStorage.removeItem('stt_selected_desk_theme');
      } catch (e) {}
    }

    if (window.frappe && frappe.boot && frappe.boot.user) {
      frappe.boot.user.desk_theme = choice;
    }
    if (window.frappe && frappe.xcall) {
      frappe.xcall('sage_gray_theme.api.switch_theme', { theme: choice });
    }
  }

  function queryAllDeep(selector, root) {
    root = root || document;
    var results = Array.from(root.querySelectorAll(selector));
    root.querySelectorAll('*').forEach(function (el) {
      if (el.shadowRoot) {
        results = results.concat(queryAllDeep(selector, el.shadowRoot));
      }
    });
    return results;
  }

  function findMobileThemeRow() {
    var btns = queryAllDeep('button');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      var spans = Array.from(btn.querySelectorAll('span')).filter(function (s) {
        return s.children.length === 0 && s.textContent.trim().length > 0;
      });
      var labelSpan = spans.find(function (s) { return s.textContent.trim() === 'Theme'; });
      var valueSpan = spans.find(function (s) {
        return MOBILE_CYCLE.indexOf(s.textContent.trim()) !== -1;
      });
      if (labelSpan && valueSpan) {
        return { row: btn, valueEl: valueSpan };
      }
    }
    return null;
  }

  // Keep the displayed label in sync with the active theme
  setInterval(function () {
    var found = findMobileThemeRow();
    if (!found) return;
    var cur = getCurrentMobileTheme();
    if (found.valueEl.textContent.trim() !== cur) {
      found.valueEl.textContent = cur;
    }
  }, 200);

  // Window-level capture fires BEFORE sage_teal_theme's button-level listener
  window.addEventListener(
    'click',
    function (e) {
      var path = e.composedPath ? e.composedPath() : [e.target];
      var found = findMobileThemeRow();
      if (!found) return;

      if (path.indexOf(found.row) !== -1) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        var current = getCurrentMobileTheme();
        var idx = MOBILE_CYCLE.indexOf(current);
        var next = MOBILE_CYCLE[(idx + 1) % MOBILE_CYCLE.length];

        applyMobileThemeChoice(next);
        found.valueEl.textContent = next;

        if (window.frappe && frappe.show_alert) {
          frappe.show_alert(__('Theme Changed to {0}', [next]), 2);
        }
      }
    },
    true
  );
})();

