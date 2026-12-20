// Vercel Speed Insights: page speed only. Same setup as @vercel/speed-insights, without a build step.
// The part of the address after # says which screen someone is on, so it never leaves the phone.
window.si = window.si || function (...a) { (window.siq = window.siq || []).push(a); };
window.si('beforeSend', ev => ({ ...ev, url: ev.url.split('#')[0] }));
const s = document.createElement('script');
s.src = '/_vercel/speed-insights/script.js';
s.defer = true;
s.dataset.sdkn = '@vercel/speed-insights';
s.dataset.sdkv = '2.1.1';
document.head.append(s);
