import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { pick } from './pick.js';

const $ = (s, r = document) => r.querySelector(s);
const still = !document.documentElement.classList.contains('motion');

if (!still) {
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ autoRaf: false });
  // In-page links: aim from the real scroll position (Lenis can be a frame behind a native jump) and take focus along
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1));
    if (!to || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const y = to === document.body ? 0 : to.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(to).scrollMarginTop) || 0);
    lenis.scrollTo(y);
    if (to !== document.body) to.focus({ preventScroll: true }); else document.querySelector('.mark').focus({ preventScroll: true });
    history.pushState(null, '', a.hash);
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.lenis = lenis;

  const vh = (n) => () => innerHeight * n, vw = (n) => () => innerWidth * n;
  const portrait = () => innerWidth <= innerHeight;
  const disc = $('.sun-disc'), sunAt = (land, port) => () => innerHeight * (portrait() ? port : land) - disc.offsetTop - disc.offsetHeight / 2;
  // Hero: the front sheets drop, the photo tears apart, the sun sinks through the gap
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
    .to('.layer.navy', { y: vh(0.75), duration: 0.42 }, 0)
    .to('.layer.teal', { y: vh(0.62), duration: 0.5 }, 0.02)
    .to('.top', { y: vh(-0.3), duration: 0.3 }, 0.12)
    .to('.up', { y: () => -innerHeight * 0.4 - innerWidth * (portrait() ? 1.1 : 0.5), duration: 0.6, ease: 'power1.in' }, 0.14)
    .to(['.sky', '.title'], { y: () => -innerHeight * 0.4 - innerWidth * (portrait() ? 0.9 : 0.42), duration: 0.66, ease: 'power1.in' }, 0.12)
    .to('.low', { y: () => innerHeight * 0.5 + innerWidth * 0.3, duration: 0.6, ease: 'power2.in' }, 0.22)
    .to('.sun-disc', { y: sunAt(0.82, 0.66), duration: 0.34, ease: 'sine.inOut' }, 0)
    .to('.sun-disc', { y: sunAt(0.76, 0.6), duration: 0.14, ease: 'sine.inOut' }, 0.34)
    .to('.sun-disc', { y: sunAt(1.4, 1.3), duration: 0.3, ease: 'sine.in' }, 0.48)
    .fromTo('.dusk img', { scale: 1.12 }, { scale: 1, duration: 0.85 }, 0.15)
    .fromTo('.dusk-copy', { y: vh(0.12), autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.18, ease: 'power2.out' }, 0.66)
    .to({}, { duration: 0.12 });

  // Further down, sheets slide against each other by a few percent
  const drift = (el, from, to, trigger = el) => gsap.fromTo(el, { y: vw(from) }, { y: vw(to), ease: 'none', scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
  drift('.madeira h3', 0.05, -0.05, '.madeira');
  drift('.ursa picture', 0.04, -0.04, '.ursa');
  drift('.zakynthos picture', 0.05, -0.05, '.zakynthos');
  drift('.sasso h3', 0.03, -0.03, '.sasso');
  gsap.fromTo('.carry img', { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.carry', start: 'top bottom', end: 'bottom top', scrub: true } });
}

// Section edges load as soon as the page is idle, so a jump never lands on a bare edge
const edges = () => document.querySelectorAll('.torn img').forEach((i) => { i.fetchPriority = 'low'; i.loading = 'eager'; });
if (document.readyState === 'complete') edges(); else addEventListener('load', edges);

// Enquiry form: checked in the browser, sent nowhere
const form = $('form'), done = $('.done'), send = $('button', form);
send.disabled = false;
const control = new Map([...form.querySelectorAll('select')].map((s) => [s, pick(s)])), seen = (f) => control.get(f) ?? f; // what the visitor sees and focuses
document.querySelectorAll('[data-place]').forEach((a) => a.addEventListener('click', () => { form.elements.place.value = a.dataset.place; form.elements.place.dispatchEvent(new Event('change')); check(form.elements.place, true); }));

const messages = {
  place: () => 'Pick a route, or "Not sure yet".', month: () => 'Pick a month.',
  people: (f) => (f.value && +f.value > 8 ? 'A group is eight people at most.' : 'Give a whole number from 1 to 8.'),
  name: () => 'Tell us your name.', email: (f) => (f.value ? 'That email address looks incomplete.' : 'Add an email address.'),
};
function check(f, quiet) {
  if (!messages[f.name]) return true;
  const el = seen(f), ok = f.checkValidity() && f.value.trim() !== '' && (f.type !== 'email' || /\.[a-z]{2,}$/i.test(f.value.trim()));
  let e = $(`#${f.id}-err`);
  if (ok) { e?.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } else if (!quiet) {
    if (!e) { e = document.createElement('span'); e.className = 'err'; e.id = `${f.id}-err`; (el.closest('.pick') ?? el).after(e); }
    e.textContent = messages[f.name](f); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', e.id);
  }
  return ok;
}
const fields = [...form.elements].filter((f) => f.name);
fields.forEach((f) => f.addEventListener('input', () => { if (seen(f).hasAttribute('aria-invalid')) check(f); }));
form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const bad = fields.filter((f) => !check(f));
  if (bad.length) return seen(bad[0]).focus();
  const d = new FormData(form), n = +d.get('people'), where = d.get('place') === 'Not sure yet' ? 'a route to be decided' : d.get('place');
  const h = document.createElement('p'), p = document.createElement('p'), b = document.createElement('button');
  h.className = 'big'; h.textContent = 'That all checks out';
  p.textContent = `${where[0].toUpperCase() + where.slice(1)} in ${d.get('month')}, ${n === 1 ? 'one person' : `${n} people`}. Overcliff is invented, so this went nowhere and nobody will reply.`;
  b.className = 'btn'; b.type = 'button'; b.textContent = 'Change it';
  b.addEventListener('click', () => { done.hidden = true; form.hidden = false; seen(fields[0]).focus(); });
  done.replaceChildren(h, p, b); form.hidden = true; done.hidden = false; done.focus();
  if (!still) ScrollTrigger.refresh();
});
