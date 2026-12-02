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
  const markup = snapshot.includes('<!-- visit-information -->')
    ? snapshot.replace('<!-- visit-information -->', visitInformation({ showBookingLink: page.filename === 'home.html' }))
    : snapshot;
  return page.filename === 'contact.html'
    ? addAppointmentBooking(markup, process.env.GOOGLE_CALENDAR_BOOKING_URL)
    : markup;
}
