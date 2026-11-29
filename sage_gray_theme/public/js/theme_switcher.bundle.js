frappe.provide("frappe.ui");

// Extend Frappe's built-in ThemeSwitcher to include "Sage Gray"
const OriginalThemeSwitcher = frappe.ui.ThemeSwitcher;

frappe.ui.ThemeSwitcher = class CustomThemeSwitcher extends OriginalThemeSwitcher {
  fetch_themes() {
    return new Promise((resolve) => {
      this.themes = [
        {
          name: "light",
          label: __("Frappe Light"),
          info: __("Light Theme"),
        },
        {
          name: "dark",
          label: __("Timeless Night"),
          info: __("Dark Theme"),
        },
        {
          name: "sage_gray",
          label: __("Sage Gray"),
          info: __("Eye-Cool Mist Sage Theme"),
        },
        {
          name: "automatic",
          label: __("Automatic"),
          info: __("Uses system's theme to switch between light and dark mode"),
        },
      ];
      resolve(this.themes);
    });
  }
};

// Apply saved theme immediately on page load
$(document).ready(() => {
  const savedTheme = frappe.boot?.user?.desk_theme;
  if (savedTheme && savedTheme.toLowerCase().replace(/\s+/g, "_") === "sage_gray") {
    document.documentElement.setAttribute("data-theme", "sage_gray");
  }
});
