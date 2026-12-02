export const visitAddress = '408B Joo Chiat Rd, Singapore 427635';
export const visitMapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(visitAddress);

export function visitInformation({ showBookingLink = false } = {}) {
  return `<section id="visit-information" class="visit-information" aria-labelledby="visit-information-title">
  <h2 id="visit-information-title">Plan your visit</h2>
  <dl>
    <div><dt>Visit rates</dt><dd>S$20 for 2 hours, or S$15 for the first hour plus S$5 for every additional hour.</dd></div>
    <div><dt>House rule</dt><dd>Please wear socks for your visit.</dd></div>
    <div><dt>Address</dt><dd><a href="${visitMapUrl.replaceAll('&', '&amp;')}">${visitAddress}</a></dd></div>
    <div><dt>Opening hours</dt><dd>Wednesday to Saturday, 1pm–8pm<br>Sunday, 1pm–6pm<br>Monday and Tuesday, closed</dd></div>
  </dl>${showBookingLink ? '\n  <a class="home-visit-button home-visit-button--primary visit-information-book" href="/contact#book-a-visit">Book a visit</a>' : ''}
</section>`;
}
