import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse, parseFragment, serializeOuter } from 'parse5';

const origin = 'https://safetails.framer.website';
const sourceDir = '.reference-pages';
const pageDir = 'lib/snapshots';
const cssDir = 'public/reference';
const knownStyle = ['data-framer-font-css', 'data-framer-breakpoint-css', 'data-framer-css-ssr-minified', 'data-framer-html-style'];
const cdnUrl = /https:\/\/(?:framerusercontent\.com\/(?:assets|images)\/|fonts\.gstatic\.com\/)[^\s"'<>),]+/g;
const assets = new Map();
const pages = {};
const benefitCards = new Map([
  ['framer-11zdw7b-container', -1], ['framer-owxqvu-container', 1], ['framer-1gpmjl9-container', -1],
]);
const testimonialCards = new Map([
  ['framer-18ro64h-container', -2], ['framer-10mlgoz-container', 2], ['framer-zdo6r3-container', -3],
]);
const faqPlus = '<svg viewBox="0 0 256 256" aria-hidden="true" focusable="false" style="display:block;width:100%;height:100%;fill:var(--token-7dd94c59-dd7a-40ba-9c40-54c289b1efeb,#303030)"><path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z"></path></svg>';
const get = (node, name) => node.attrs?.find((attr) => attr.name === name)?.value;
const text = (node) => node?.childNodes?.map((child) => child.value ?? text(child)).join('') ?? '';
const descendants = (node) => [node, ...(node.childNodes ?? []).flatMap(descendants)];
const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);

function set(node, name, value) {
  node.attrs = node.attrs.filter((attr) => attr.name !== name);
  if (value !== null) node.attrs.push({ name, value });
}

function localize(value) {
  return value.replace(cdnUrl, (url) => {
    const pathname = new URL(url).pathname;
    const filename = pathname.split('/').at(-1);
    const dot = filename.lastIndexOf('.');
    if (dot === -1 || !/\.(?:avif|gif|jpe?g|mp4|png|svg|ttf|webm|webp|woff2?)$/i.test(filename)) return url;
    const path = '/reference/media/' + hash(url) + filename.slice(dot);
    assets.set(url, path);
    return path;
  });
}

function restoreVisibleStyle(node, value) {
  const row = /^Members scroll ([12])$/.exec(get(node, 'data-framer-name'));
  if (row) {
    set(node, 'data-safetails-pan', row[1]);
    return value.replace(/(^|;)\s*transform:[^;]*/g, '$1');
  }

  const classname = get(node, 'class');
  if (benefitCards.has(classname)) {
    set(node, 'data-safetails-scroll', 'card');
    return value.replace(/(^|;)\s*transform:[^;]*/g, '$1')
      + ';--safetails-card-angle:' + benefitCards.get(classname) + 'deg';
  }
  if (testimonialCards.has(classname)) {
    set(node, 'data-safetails-testimonial', String(testimonialCards.get(classname)));
    return value.replace(/(^|;)\s*transform:[^;]*/g, '$1');
  }

  const appears = get(node, 'data-framer-appear-id') !== undefined;
  const opacity = /(?:^|;)\s*opacity:\s*(0(?:\.\d+)?)\s*(?=;|$)/.exec(value)?.[1];
  if (opacity === undefined || (!appears && Number(opacity) > 0.001)) return value;
  const declarations = value.split(';');
  const properties = Object.fromEntries(
    [...value.matchAll(/(?:^|;)\s*(display|will-change|transform|filter|visibility):\s*([^;]+)/g)]
      .map(([, name, val]) => [name, val.trim()]),
  );
  const slideshow = node.tagName === 'section' && node.childNodes.some((child) =>
    get(child, 'aria-label') === 'Slideshow pagination controls');
  const lettering = node.tagName === 'span' && properties.display === 'inline-block';
  const exiting = /^(?:translate|scale|none)/.test(properties.transform);
  const animated = exiting && (properties['will-change'] === 'transform' || lettering);
  if (!appears && !slideshow && !animated) return value;

  const settled = declarations.filter((part) => !/^\s*(?:opacity|transform|filter|visibility)\s*:/.test(part));
  // Invisible slideshow copies are controlled by the carousel.
  if (animated && !appears && properties.visibility !== 'hidden') {
    set(node, 'data-safetails-scroll', lettering ? 'text' : 'element');
    settled.push('--safetails-scroll-transform:' + properties.transform);
    if (properties.filter) settled.push('--safetails-scroll-filter:' + properties.filter);
  }
  return settled.join(';');
}

function addEntrance(node, animation) {
  if (!animation || get(node, 'data-framer-layout-hint-center-x')) return;
  const { initial, animate } = animation;
  const { delay = 0, duration, ease } = animate?.transition ?? {};
  if (!initial || !Number.isFinite(initial.opacity) || !Number.isFinite(duration) || !Number.isFinite(delay)) return;
  const transform = [];
  for (const [key, unit, name] of [
    ['x', 'px', 'translateX'], ['y', 'px', 'translateY'], ['rotate', 'deg', 'rotate'],
    ['rotateX', 'deg', 'rotateX'], ['rotateY', 'deg', 'rotateY'],
    ['skewX', 'deg', 'skewX'], ['skewY', 'deg', 'skewY'],
  ]) {
    if (Number.isFinite(initial[key]) && initial[key] !== 0) transform.push(name + '(' + initial[key] + unit + ')');
  }
  if (Number.isFinite(initial.scale) && initial.scale !== 1) transform.push('scale(' + initial.scale + ')');
  const easing = Array.isArray(ease) && ease.length === 4 && ease.every(Number.isFinite)
    ? 'cubic-bezier(' + ease.join(',') + ')' : 'ease-out';
  const declarations = [
    '--safetails-from-opacity:' + initial.opacity,
    '--safetails-from-transform:' + (transform.join(' ') || 'none'),
    '--safetails-duration:' + duration + 's',
    '--safetails-delay:' + delay + 's',
    '--safetails-ease:' + easing,
  ];
  set(node, 'data-safetails-entrance', '');
  set(node, 'style', [get(node, 'style'), ...declarations].filter(Boolean).join(';'));
}

function clean(node, url, animations) {
  if (node.nodeName === '#comment') return false;
  if (['script', 'style', 'template', 'object', 'embed', 'base', 'link'].includes(node.tagName)) return false;
  if (node.tagName === 'iframe' && !get(node, 'src')?.startsWith('https://maps.google.com/maps?')) return false;
  if (node.attrs) {
    node.attrs = node.attrs.filter(({ name }) =>
      !/^on/i.test(name) && !['srcdoc', 'action', 'formaction', 'data-framer-hydrate-v2'].includes(name),
    );
    for (const attr of node.attrs) {
      if (/^\s*(?:javascript|vbscript):/i.test(attr.value)) attr.value = '';
      if (attr.name === 'href' && node.tagName === 'a' && /^\.?\.?\/|^https?:/i.test(attr.value) && !attr.value.startsWith('//')) {
        const target = new URL(attr.value, url);
        if (target.origin === origin) attr.value = target.pathname + target.search + target.hash;
      }
      attr.value = localize(attr.value);
    }
    const style = get(node, 'style');
    if (style && get(node, 'class') !== 'framer-qyltjq') {
      set(node, 'style', restoreVisibleStyle(node, style));
    }
    if (node.tagName === 'video') {
      set(node, 'muted', '');
      set(node, 'autoplay', '');
      set(node, 'preload', 'metadata');
    }
    if (node.tagName === 'iframe') set(node, 'title', 'Shelter location map');
    if (node.tagName === 'a' && get(node, 'data-framer-page-link-current') === 'true') set(node, 'aria-current', 'page');
    if (['framer-qyltjq', 'framer-149ri8x'].includes(get(node, 'class')) && /opacity:\s*0(?:;|$)/.test(get(node, 'style') ?? '')) {
      set(node, 'aria-hidden', 'true');
    }
    if (node.tagName === 'button' && !get(node, 'type')) {
      let parent = node.parentNode;
      while (parent?.tagName && !['a', 'form'].includes(parent.tagName)) parent = parent.parentNode;
      if (parent?.tagName === 'a') set(node, 'tabindex', '-1');
    }
    if (node.tagName === 'input' && get(node, 'tabindex') === '-1' && get(node, 'aria-hidden') === 'true') return false;
    const entrance = animations[get(node, 'data-framer-appear-id')];
    addEntrance(node, entrance?.default);
  }
  if (node.childNodes) node.childNodes = node.childNodes.filter((child) => clean(child, url, animations));
  if (get(node, 'class') === 'framer-c4tfda-container' && !descendants(node).some((child) => child.tagName === 'svg')) {
    const [icon] = parseFragment(faqPlus).childNodes;
    icon.parentNode = node;
    node.childNodes.push(icon);
  }
  return true;
}

mkdirSync(pageDir, { recursive: true });
mkdirSync(cssDir, { recursive: true });
const sources = new Map(readdirSync('inspo').filter((name) => name.endsWith('.html')).map((name) => [name, 'inspo/' + name]));
for (const name of readdirSync(sourceDir)) {
  if (name.endsWith('.html')) sources.set(name, sourceDir + '/' + name);
}

for (const [filename, source] of [...sources].sort()) {
  const name = filename.slice(0, -5);
  const route = name === 'home' ? '/' : '/' + name.replaceAll('--', '/');
  const url = origin + route;
  const document = parse(readFileSync(source, 'utf8'));
  const nodes = descendants(document);
  const animationData = nodes.find((node) => get(node, 'id') === '__framer__appearAnimationsContent');
  const animations = animationData ? JSON.parse(text(animationData)) : {};
  const supplied = ['home', 'about', 'adoption', 'events', 'contact'].includes(name);
  const metadata = supplied ? descendants(parse(readFileSync('inspo/' + filename, 'utf8'))) : nodes;
  const description = get(metadata.find((node) => get(node, 'name') === 'description') ?? {}, 'content') ?? '';
  const icon = get(metadata.find((node) => get(node, 'rel') === 'icon') ?? {}, 'href');
  const styles = [...new Set(nodes.filter((node) => node.tagName === 'style' && knownStyle.some((key) => get(node, key) !== undefined)).map(text))];
  const fonts = localize(styles.shift() ?? '');
  const stylesheet = localize(styles.join('\n'));
  const css = '/reference/' + name + '.css';
  const fontCss = '/reference/fonts-' + hash(fonts) + '.css';
  writeFileSync('public' + css, stylesheet);
  writeFileSync('public' + fontCss, fonts);

  const markup = ['main', '__framer-badge-container', 'svg-templates'].map((id) => {
    const node = nodes.find((entry) => get(entry, 'id') === id);
    if (!node) return '';
    clean(node, url, animations);
    return serializeOuter(node);
  }).join('\n');

  if (!markup.includes('id="main"')) throw new Error('Missing page markup for ' + route);
  writeFileSync(pageDir + '/' + filename, markup);
  pages[route] = { filename, css, fontCss, title: text(metadata.find((node) => node.tagName === 'title')), description, icon: icon && localize(icon) };
}

writeFileSync('lib/pages.json', JSON.stringify(pages, null, 2) + '\n');
writeFileSync(sourceDir + '/assets.json', JSON.stringify([...assets], null, 2) + '\n');
console.log('Imported ' + Object.keys(pages).length + ' pages and found ' + assets.size + ' media variants.');
