import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import 'server-only';
import pages from './pages.json';
import { addAppointmentBooking } from './calendar-booking.mjs';
import { visitInformation } from './visit-information.mjs';

export const sitePaths = Object.keys(pages);

export function getPage(slug) {
  const pathname = '/' + (slug ?? []).join('/');
  return Object.hasOwn(pages, pathname) ? pages[pathname] : null;
}

export async function readPageMarkup(page) {
  const snapshot = await readFile(join(process.cwd(), 'lib', 'snapshots', page.filename), 'utf8');
  if (page.filename === 'home.html') {
    const cat = await readFile(join(process.cwd(), 'lib', 'snapshots', 'home-hero-cat.svg'), 'utf8');
    return snapshot.replace('<!-- home-hero-cat -->', cat);
  }
  if (page.filename === 'contact.html') {
    const markup = snapshot.replace('<!-- visit-information -->', visitInformation());
    return addAppointmentBooking(markup, process.env.GOOGLE_CALENDAR_BOOKING_URL);
  }
  return snapshot;
}
