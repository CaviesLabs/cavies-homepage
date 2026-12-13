import type { Viewport } from "next";

// The dark theme, page by page. A page that has been done in dark exports `viewport = darkReady`: its head
// then says `<meta name="color-scheme" content="light dark">`, and globals.css gives it the dark roles when
// the visitor's system asks for dark. A page without it stays wholly light, its header and footer included.
// The browser's own parts (scroll bars, form controls) and its bar colour follow on a page that opted in.

// THE SWITCH for the live site. True: the dark theme is live (Meow, 13 Dec 2026, "40a"). A page that has
// opted in follows the visitor's system, light or dark; a page that has not stays wholly light. Setting it
// to false again gives a wholly light production build, the way back in code: no page opts in, and the
// head has no color-scheme or theme-color meta (the switch then shows nowhere, as no page opted in). A
// test build (SITE_NOINDEX=1) always has the dark theme, whatever this says.
export const darkThemeInProduction = true;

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

// The light and dark switch (components/theme-switch.tsx), Meow, 13 Dec 2026. Where it shows: one line each.
// Set one to false to drop that place.
export const themeSwitchIn = { header: true, footer: true };

// A press of the switch is kept in the visitor's browser under this one key, "dark" or "light". With no key
// the page follows the system. A press back to what the system asks for removes the key.
export const themeStoreKey = "cavies-theme";

// The head script, in every build (app/layout.tsx), before the first paint. It marks <html> with data-js, so
// the switch shows only with JavaScript, and it applies a stored choice: data-theme on <html> and the
// phone's bar colour (theme-color). The dark rules in globals.css read data-theme only on a page that opted
// in, so a stored "dark" changes nothing on /in-action or the Oddly Orderly pages; the bar colour is set
// only where the page has the color-scheme meta too. Storage blocked: the page follows the system.
// A test build only (SITE_NOINDEX=1) also takes ?theme=dark or ?theme=light, which forces one theme without
// storing it, so both can be seen without changing the system setting. A production build has no ?theme=.
const themeScript = (testBuild: boolean) =>
  `(function(){var d=document.documentElement;d.setAttribute("data-js","");try{var t=null;` +
  (testBuild ? `t=new URLSearchParams(location.search).get("theme");if(t!=="dark"&&t!=="light")t=null;` : "") +
  `if(!t){try{t=localStorage.getItem("${themeStoreKey}");}catch(e){}}` +
  `if(t==="dark"||t==="light"){d.setAttribute("data-theme",t);var c=t==="dark"?"${darkGround}":"${lightGround}";` +
  `var s=function(){if(!document.querySelector('meta[name="color-scheme"][content="light dark"]'))return;document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c);});};` +
  `s();document.addEventListener("DOMContentLoaded",s);}}catch(e){}})();`;

export const headThemeScript = themeScript(process.env.SITE_NOINDEX === "1");
