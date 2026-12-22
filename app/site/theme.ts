/** Theme: light or dark, plus one accent colour that everything else is worked out from. */
export const DEFAULT_ACCENT = "#fff700";
export type Theme = { mode: "light" | "dark"; color: string };
type Win = Window & { __theme?: (next?: { mode?: string | null; color?: string | null }) => Theme };

/**
 * Runs in <head> before the first paint, so the page never flashes the wrong theme.
 * Plain ES5 on purpose: it is inlined as is. Follows the device until the visitor picks a mode.
 */
export const THEME_SCRIPT = `(function(){
var d=document.documentElement,q=matchMedia("(prefers-color-scheme: dark)"),D="${DEFAULT_ACCENT}",s={};
try{s=JSON.parse(localStorage.getItem("theme"))||{}}catch(e){}
function rgb(h){return [1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function lum(c){var v=c.map(function(x){x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function con(a,b){var x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
var K=[18,18,18],W=[255,255,255];
window.__theme=function(n){
if(n){for(var k in n)s[k]=n[k];try{localStorage.setItem("theme",JSON.stringify(s))}catch(e){}}
var m=s.mode==="light"||s.mode==="dark"?s.mode:q.matches?"dark":"light";
var h=/^#[0-9a-f]{6}$/i.test(s.color||"")?s.color.toLowerCase():D,c=rgb(h),l=c,t=0;
while(con(l,K)<4.5&&t<1){t+=.04;l=c.map(function(x){return Math.round(x+(255-x)*t)})}
d.dataset.mode=m;
d.style.setProperty("--y",h);
d.style.setProperty("--oy",con(c,K)>=con(c,W)?"#121212":"#ffffff");
d.style.setProperty("--yd","rgb("+l.join(",")+")");
d.style.setProperty("--lna",m==="dark"&&con(c,K)<1.8?"#55554f":"#121212");
var e=document.querySelector("meta[name=theme-color]");if(e)e.content=h;
dispatchEvent(new Event("themechange"));
return {mode:m,color:h}};
window.__theme();
q.addEventListener("change",function(){window.__theme()});
addEventListener("DOMContentLoaded",function(){window.__theme()});
})()`;

/** Reads the current theme, or changes it when given something. null goes back to the default. */
export const theme = (next?: { mode?: Theme["mode"] | null; color?: string | null }): Theme =>
  (window as Win).__theme?.(next) ?? { mode: "light", color: DEFAULT_ACCENT };

/** Calls back on every theme change. Returns the clean-up. */
export function onTheme(fn: () => void) {
  addEventListener("themechange", fn);
  return () => removeEventListener("themechange", fn);
}

/** The value of one of the theme's CSS variables as [r, g, b]. */
export function themeRgb(name: "--y" | "--oy" | "--yd"): [number, number, number] {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (v[0] === "#") return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number];
  return (v.match(/\d+/g) ?? ["255", "247", "0"]).slice(0, 3).map(Number) as [number, number, number];
}
