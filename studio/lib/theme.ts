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

// The light and dark switch (components/theme-switch.tsx), Meow, 13 Dec 2026. It sits in the header only
// (and in the folded menu below 375 px), not in the footer.

// A press of the switch is kept in the visitor's browser under this one key, "dark" or "light". With no key
// the page follows the system. A press back to what the system asks for removes the key.
export const themeStoreKey = "cavies-theme";

// The head script, in every build (app/layout.tsx), before the first paint. It marks <html> with data-js, so
// the switch shows only with JavaScript, and it applies a stored choice as data-theme on <html>. The dark
// rules in globals.css read data-theme only on a page that opted in, so a stored "dark" changes nothing on
// /in-action or the Oddly Orderly pages. Storage blocked: the page follows the system.
// A test build only (SITE_NOINDEX=1) also takes ?theme=dark or ?theme=light, which forces one theme without
// storing it, so both can be seen without changing the system setting. A production build has no ?theme=.
//
// The phone's bar colour (theme-color) has one rule, `bar` below, and only this script runs it. When <html>
// has data-theme and the page has the color-scheme meta, every theme-color meta carries that theme's ground;
// otherwise no meta is touched. It runs at once, and again whenever the head changes (a link tap puts the
// next page's metas in it, with their own values) or data-theme changes (a press of the switch). It reads
// data-theme each time it runs, and it writes only a value that differs, so its own writes end there. No
// data-theme (nothing stored, no press): it writes nothing. Without MutationObserver it still runs at once
// and at DOMContentLoaded; nothing in it can throw. It holds no "<", so no page can read it as a tag.
const themeScript = (testBuild: boolean) =>
  `(function(){var d=document.documentElement;d.setAttribute("data-js","");` +
  `var bar=function(){try{var t=d.getAttribute("data-theme");if(t!=="dark"&&t!=="light")return;` +
  `if(!document.querySelector('meta[name="color-scheme"][content="light dark"]'))return;` +
  `var c=t==="dark"?"${darkGround}":"${lightGround}",m=document.querySelectorAll('meta[name="theme-color"]');` +
  `for(var i=m.length;i--;)if(m[i].getAttribute("content")!==c)m[i].setAttribute("content",c);}catch(e){}};` +
  `try{var t=null;` +
  (testBuild ? `t=new URLSearchParams(location.search).get("theme");if(t!=="dark"&&t!=="light")t=null;` : "") +
  `if(!t){try{t=localStorage.getItem("${themeStoreKey}");}catch(e){}}` +
  `if(t==="dark"||t==="light")d.setAttribute("data-theme",t);}catch(e){}` +
  `bar();try{var o=new MutationObserver(bar);` +
  `if(document.head)o.observe(document.head,{childList:true,subtree:true,attributes:true,attributeFilter:["content","name"]});` +
  `o.observe(d,{attributes:true,attributeFilter:["data-theme"]});}catch(e){}` +
  `document.addEventListener("DOMContentLoaded",bar);})();`;

export const headThemeScript = themeScript(process.env.SITE_NOINDEX === "1");
