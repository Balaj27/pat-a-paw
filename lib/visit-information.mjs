export const visitAddress = '408B Joo Chiat Rd, Singapore 427635';
export const visitMapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(visitAddress);

export function visitInformation() {
  return `<section id="visit-information" class="visit-information" aria-labelledby="visit-information-title">
  <h2 id="visit-information-title">Plan your visit</h2>
  <dl>
    <div>
      <dt>House rules:</dt>
      <dd>Please wear socks during your visit, and kindly follow the house rules posted in the shelter.</dd>
      <dd>This helps us keep our cats safe!</dd>
    </div>
    <div><dt>Address</dt><dd><a href="${visitMapUrl.replaceAll('&', '&amp;')}">${visitAddress}</a></dd></div>
    <div>
      <dt>Appointment hours</dt>
      <dd>Wednesday to Saturday, 1pm–8pm<br>Sunday, 1pm–6pm<br>Monday and Tuesday, closed</dd>
      <dd><strong>Visits by appointment only.</strong></dd>
    </div>
  </dl>
</section>`;
}
