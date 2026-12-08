const contactPageForm = document.querySelector('.public-contact .contact-form');

contactPageForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = new FormData(contactPageForm);
  const body = [
    'Name: ' + fields.get('name').trim(),
    'Email: ' + fields.get('email').trim(),
    'Property type: ' + contactPageForm.elements.propertyType.selectedOptions[0].textContent,
    'Time horizon: ' + contactPageForm.elements.timeHorizon.selectedOptions[0].textContent,
  ].join('\r\n');
  location.href = contactPageForm.action + '?subject=' + encodeURIComponent('Polani real estate inquiry') + '&body=' + encodeURIComponent(body);
});
