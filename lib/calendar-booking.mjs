import { parseFragment, serialize } from 'parse5';

function getBookingUrl(value) {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.username || url.password) return null;

    const schedulePath = url.pathname.replace(/^\/calendar\/u\/\d+\//, '/calendar/');
    if (url.origin === 'https://calendar.google.com'
      && /^\/calendar\/appointments\/schedules\/[\w-]+\/?$/.test(schedulePath)) {
      const bookingUrl = new URL(schedulePath, url.origin);
      const embedUrl = new URL(bookingUrl);
      embedUrl.searchParams.set('gv', 'true');
      return { bookingUrl: bookingUrl.href, embedUrl: embedUrl.href };
    }

    if (url.origin === 'https://calendar.app.google' && /^\/[\w-]+\/?$/.test(url.pathname)) {
      return { bookingUrl: new URL(url.pathname, url.origin).href };
    }
  } catch {
    return null;
  }
  return null;
}

function findContactForm(node) {
  if (node.tagName === 'form' && node.attrs.some(({ name, value }) =>
    name === 'class' && value.split(/\s+/).includes('framer-1ya83vf'))) return node;
  for (const child of node.childNodes ?? []) {
    const match = findContactForm(child);
    if (match) return match;
  }
  return null;
}

export function addAppointmentBooking(markup, scheduleUrl) {
  const document = parseFragment(markup);
  const form = findContactForm(document);
  if (!form) return markup;

  const schedule = getBookingUrl(scheduleUrl);
  if (!schedule) {
    form.attrs.push({ name: 'id', value: 'booking-form' });
    const [status] = parseFragment(
      '<p class="framer-text appointment-booking-message">Online booking is currently unavailable. Use this form to request a visit.</p>',
    ).childNodes;
    status.parentNode = form;
    form.childNodes.unshift(status);
    return serialize(document);
  }

  // The booking provider collects the details and confirms the chosen slot.
  const panel = parseFragment(
    '<section id="booking-form" class="appointment-booking" aria-labelledby="appointment-booking-title">'
    + '<h2 class="framer-text" id="appointment-booking-title">Choose a time slot</h2>'
    + (schedule.embedUrl ? '<iframe class="appointment-booking-calendar" title="Pat a Cat appointment booking" loading="lazy"></iframe>' : '')
    + '<a class="appointment-booking-link" target="_blank" rel="noopener noreferrer">Open Google Calendar booking</a>'
    + '</section>',
  ).childNodes[0];
  const iframe = panel.childNodes.find((node) => node.tagName === 'iframe');
  if (iframe) iframe.attrs.push({ name: 'src', value: schedule.embedUrl });
  const link = panel.childNodes.find((node) => node.tagName === 'a');
  link.attrs.push({ name: 'href', value: schedule.bookingUrl });
  panel.parentNode = form.parentNode;
  const siblings = form.parentNode.childNodes;
  siblings[siblings.indexOf(form)] = panel;
  return serialize(document);
}
