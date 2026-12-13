import type { Viewport } from "next";

// The dark theme, page by page. A page that has been done in dark exports `viewport = darkReady`: its head
// then says `<meta name="color-scheme" content="light dark">`, and globals.css gives it the dark roles when
// the visitor's system asks for dark. A page without it stays wholly light, its header and footer included.
// The browser's own parts (scroll bars, form controls) and its bar colour follow on a page that opted in.

// THE SWITCH for the live site. False: a production build carries no dark theme at all. No page opts in,
// so the head has no color-scheme meta, no theme-color meta and no theme script, and a visitor whose system
// is dark sees the light site, whole. The dark values stay in globals.css and cost nothing while no page
// opts in. It stays false until every page is done in dark and Meow has looked; the last slice of the
// roll-out sets it to true. A test build (SITE_NOINDEX=1) always has the dark theme, whatever this says.
export const darkThemeInProduction = false;

/** True when this build gives the done pages the dark theme: a test build always, production only once
    the switch above is on. */
export const darkThemeOn = darkThemeInProduction || process.env.SITE_NOINDEX === "1";

export const darkGround = "#1f1619";
export const lightGround = "#f7f7f2";

export const darkReady: Viewport = darkThemeOn
  ? {
      colorScheme: "light dark",
      themeColor: [
        { media: "(prefers-color-scheme: light)", color: lightGround },
        { media: "(prefers-color-scheme: dark)", color: darkGround },
      ],
    }
  : {};

// A test build only (SITE_NOINDEX=1): ?theme=dark or ?theme=light forces one theme on a page that opted in,
// so both can be seen without changing the system setting, the phone's bar colour (theme-color) included.
// A production build never carries it, the switch above included (app/layout.tsx).
export const forceThemeScript = `(function(){try{var t=new URLSearchParams(location.search).get("theme");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t);var c=t==="dark"?"${darkGround}":"${lightGround}";var s=function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c);});};s();document.addEventListener("DOMContentLoaded",s);}}catch(e){}})();`;
