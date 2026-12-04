import cats from './adoptable-cats.json';

export const adoptableCats = cats;

const htmlEntities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
}

function catSlug(cat) {
  return cat.name.toLowerCase();
}

export function catPath(cat) {
  return '/adoption/' + catSlug(cat);
}

function catPhoto(cat, primary = false) {
  const priority = primary ? 'fetchpriority="high"' : 'loading="lazy"';
  const alt = primary ? escapeHtml(cat.name) : '';
  return `<img src="/images/adoption/${escapeHtml(catSlug(cat))}.webp" alt="${alt}" ${priority} decoding="async">`;
}

function catFacts(cat) {
  return `<p class="cat-facts"><span>${escapeHtml(cat.gender)}</span><span>${escapeHtml(cat.age)}</span></p>`;
}

export function catCards(catsToShow) {
  return `<ul class="adoptable-cat-list" role="list">${catsToShow.map((cat) => `
    <li>
      <a class="adoptable-cat-card" href="${escapeHtml(catPath(cat))}">
        <div class="adoptable-cat-card-copy">
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="#3383153094"></use></svg>
          <strong>${escapeHtml(cat.name)}</strong>
        </div>
        <div class="adoptable-cat-media">
          ${catPhoto(cat)}
          ${catFacts(cat)}
        </div>
      </a>
    </li>`).join('')}
  </ul>`;
}

export function catProfileMarkup(cat) {
  const index = adoptableCats.indexOf(cat);
  const moreCats = Array.from({ length: Math.min(4, adoptableCats.length - 1) }, (_, offset) =>
    adoptableCats[(index + offset + 1) % adoptableCats.length]);
  const details = cat.description.split('\n\n').map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('');

  return `<main class="cat-profile">
    <div class="cat-profile-hero">
      <div class="cat-profile-intro">
        <div class="cat-profile-photo">${catPhoto(cat, true)}</div>
        <div class="cat-profile-copy">
          <h1>${escapeHtml(cat.name)}</h1>
          ${catFacts(cat)}
          <section class="cat-profile-details" aria-labelledby="cat-details-title">
            <h2 id="cat-details-title">Cat Details</h2>
            ${details}
          </section>
        </div>
      </div>
    </div>
    <section class="cat-profile-more" aria-labelledby="more-cats-title">
      <div class="cat-profile-more-header">
        <h2 id="more-cats-title">More cats</h2>
        <a href="/adoption">View all cats</a>
      </div>
      ${catCards(moreCats)}
    </section>
  </main>`;
}
