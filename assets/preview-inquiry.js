document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.querySelector('[name="firstName"], [name="fullName"]')) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  if (!form.reportValidity()) return;

  const labels = {
    firstName: 'First name', lastName: 'Last name', fullName: 'Name',
    companyName: 'Company', email: 'Email', phone: 'Phone', callTime: 'Preferred time',
  };
  const details = [...new FormData(form)].flatMap(([key, value]) => (
    Object.hasOwn(labels, key) && typeof value === 'string' && value.trim() ? [labels[key] + ': ' + value.trim()] : []
  ));
  const isContact = location.pathname === '/en/contact';
  const isCallback = form.querySelector('[name="phone"]') && !form.querySelector('[name="email"]');
  const subject = isContact ? (isCallback ? 'Polani callback request' : 'Polani property inquiry') : 'Polani newsletter request';
  if (isContact && new URLSearchParams(location.search).get('project') === 'mclendon-chisholm') {
    details.unshift('Property: McLendon-Chisholm Retail Center');
  }
  location.href = 'mailto:Info@polaniginvestments.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(details.join('\r\n'));
}, true);
