const footerForm = document.querySelector('.polani-footer-form');

footerForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const details = new FormData(footerForm);
  const body = [
    'Please send Polani Group of Investments news and updates to the following address.',
    '',
    'Name: ' + details.get('First name').trim() + ' ' + details.get('Last name').trim(),
    'Email: ' + details.get('Email').trim(),
  ].join('\r\n');
  window.location.href = footerForm.action + '?subject=' + encodeURIComponent('Newsletter subscription request') + '&body=' + encodeURIComponent(body);
});
