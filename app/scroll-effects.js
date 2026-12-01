export function connectScrollEffects(root, signal) {
  connectTeamPan(root, signal);
  connectTestimonials(root, signal);
  if (!('IntersectionObserver' in window)) return;

  const groups = new Map();
  for (const element of root.querySelectorAll('[data-safetails-scroll]')) {
    const text = element.dataset.safetailsScroll === 'text';
    const target = text
      ? element.closest('h1,h2,h3,h4,h5,h6,p') ?? element.parentElement
      : element;
    const group = groups.get(target) ?? [];
    if (text) element.style.setProperty('--safetails-scroll-delay', Math.min(group.length * 14, 480) + 'ms');
    group.push(element);
    groups.set(target, group);
  }

  function reveal(target) {
    const group = groups.get(target);
    if (!group) return;
    for (const element of group) element.dataset.safetailsScrollState = 'entered';
    groups.delete(target);
    observer.unobserve(target);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRect.width && entry.intersectionRect.height) {
        reveal(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -7% 0px' });

  root.dataset.safetailsScrollReady = '';
  for (const target of groups.keys()) observer.observe(target);

  root.addEventListener('focusin', (event) => {
    for (let node = event.target; node && node !== root; node = node.parentElement) reveal(node);
  }, { signal });

  signal.addEventListener('abort', () => {
    observer.disconnect();
    delete root.dataset.safetailsScrollReady;
  }, { once: true });
}

function onScroll(update, resize, signal) {
  let frame = null;
  window.addEventListener('scroll', () => {
    if (frame !== null) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      update();
    });
  }, { passive: true, signal });
  window.addEventListener('resize', resize, { signal });
  signal.addEventListener('abort', () => {
    if (frame !== null) window.cancelAnimationFrame(frame);
  }, { once: true });
}

const clampProgress = (progress) => Math.min(1, Math.max(0, progress));

function connectTeamPan(root, signal) {
  const firstRow = root.querySelector('[data-safetails-pan="1"]');
  const secondRow = root.querySelector('[data-safetails-pan="2"]');
  const section = firstRow?.closest('section');
  if (!section || !secondRow) return;

  const phone = window.matchMedia('(max-width: 809.98px)');
  function update() {
    const { top } = section.getBoundingClientRect();
    const height = window.innerHeight;
    const progress = clampProgress((height - top) / (height + section.offsetHeight));
    // The reference uses different travel distances on phone and desktop.
    const offsets = phone.matches
      ? [672 - 1287 * progress, -612 + 1324 * progress]
      : [650 - 1350 * progress, -589 + 1390 * progress];
    firstRow.style.setProperty('--safetails-pan-x', offsets[0] + 'px');
    secondRow.style.setProperty('--safetails-pan-x', offsets[1] + 'px');
  }

  update();
  onScroll(update, update, signal);
}

function connectTestimonials(root, signal) {
  const cards = [...root.querySelectorAll('[data-safetails-testimonial]')];
  if (!cards.length) return;

  const phone = window.matchMedia('(max-width: 809.98px)');
  let positions = [];

  function update() {
    const readingLine = phone.matches ? 44 : 87;
    const distance = window.innerHeight * (phone.matches ? 0.6533 : 0.3867);
    for (const { card, naturalTop, stickyTop } of positions) {
      const progress = clampProgress((window.scrollY + stickyTop + readingLine - naturalTop) / distance);
      const angle = Number(card.dataset.safetailsTestimonial) * progress;
      card.style.setProperty('--safetails-testimonial-angle', angle + 'deg');
    }
  }

  function measure() {
    const visible = cards.filter((card) => card.getClientRects().length > 0);
    const stickyTops = visible.map((card) => Number.parseFloat(getComputedStyle(card).top));
    // Measure the natural positions before the sticky offset or rotation is applied.
    for (const card of visible) {
      card.style.position = 'relative';
      card.style.top = 'auto';
      card.style.transform = 'none';
    }
    positions = visible.map((card, index) => ({
      card,
      naturalTop: window.scrollY + card.getBoundingClientRect().top,
      stickyTop: stickyTops[index],
    }));
    for (const card of visible) {
      card.style.removeProperty('position');
      card.style.removeProperty('top');
      card.style.removeProperty('transform');
    }
    update();
  }

  measure();
  document.fonts.ready.then(() => {
    if (!signal.aborted) measure();
  });
  onScroll(update, measure, signal);
}
