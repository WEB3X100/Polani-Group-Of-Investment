const inquiryCopy = 'For information about properties and availability, complete the form to open an email draft addressed to Polani Group of Investments.';
const renderingNote = 'Project renderings are illustrative. Contact our team for property details.';
const privacyContent = [
  ['Privacy policy', 'Polani Group of Investments uses the information you choose to send by email or provide by phone to respond to your inquiry. The site prepares a draft in your email app. You decide whether to send it.'],
  ['Project tools', 'The investment calculator runs in your browser. The project map loads map data from OpenFreeMap, and satellite links open Google Maps.'],
  ['Contact', 'For questions about your information, email Info@polaniginvestments.com.'],
];
const faqItems = [
  ['Where does Polani Group of Investments work?', 'Our properties are across Dallas–Fort Worth and nearby North Texas communities.'],
  ['How can I find a property’s location?', 'Use the interactive project map to view addresses, property information, and available photos.'],
  ['How can I confirm a project’s timeline?', 'Timing depends on each project. Contact our team for its current status and schedule.'],
  ['What types of properties are in the portfolio?', 'The portfolio spans neighborhood retail, residential properties, and land.'],
  ['What is Polani’s flagship development?', 'McLendon-Chisholm Retail Center is a planned 13,500-square-foot development at State Highway 205 and FM 550. Tara Farms Plaza is a separate completed retail center in Anna.'],
  ['Can I see a site plan?', 'The Tara Farms Plaza project page includes an illustrative site plan and aerial projection.'],
  ['How do I check a property’s availability?', 'Send the team an inquiry with the property name and your preferred timeline.'],
  ['How does the investment calculator work?', 'It illustrates how an investment could be allocated across phases. The examples are hypothetical.'],
  ['Where can I ask about project milestones?', 'Open Projects to explore the phase calculator or contact our team for details about a particular project.'],
  ['Who can I contact about investment terms?', 'Contact Polani Group of Investments to discuss current opportunities and terms.'],
  ['How can I contact the team?', 'Use the Contact page or email Info@polaniginvestments.com.'],
  ['Can I request a callback?', 'Select Callback on the Contact page and provide your preferred time and phone number.'],
].map(([question, answer]) => ({ question, answer }));

const faqPattern = () => /("Faq":\{"heading":"FAQ","intro":")[^"]*(".*?"items":)(\[(?:\{"question":"(?:[^"\\]|\\.)*","answer":"(?:[^"\\]|\\.)*"\},?)*\])/g;

export function updateReleaseCopy(text) {
  return text
    .replace(/Disclaimer: Upon completion of the project[^"<]*?(?:Republic of Serbia|Republic of Serbia’s real estate cadastre)\./gi, renderingNote)
    .replace(/For more information regarding available properties at (?:Belgrade Arbor|Polani Group Of Investments), please fill out the form and we will contact you shortly\./gi, inquiryCopy)
    .replace(/I want to be informed about other projects of companies operating within Perose Property Group/gi, 'I would like to hear about other Polani Group of Investments projects')
    .replace(/I want to receive notifications via WhatsApp and Viber/gi, 'I would like to receive updates by email or phone')
    .replace(/Perose Property Group/gi, 'Polani Group of Investments')
    .replace(/https:\/\/www\.awwwards\.com\/sites\/belgrade-arbor\/?/gi, '/en')
    .replace(/(?:mailto:)?(?:sales|office|info|contact|privacy)@(?:belgradearbor\.rs|perose\.rs)/gi, (email) => (email.startsWith('mailto:') ? 'mailto:' : '') + 'Info@polaniginvestments.com');
}

function privacyHtml() {
  return privacyContent.map(([heading, copy]) => '<h2 class="heading-2 mt-16 first:mt-0">' + heading
    + '</h2><p class="paragraph mt-4 first:mt-0">' + copy.replace('Info@polaniginvestments.com', '<a href="mailto:Info@polaniginvestments.com" class="underline underline-offset-2 transition hover:opacity-70">Info@polaniginvestments.com</a>') + '</p>').join('');
}

export function replaceReleaseMarkup(html, payload, path) {
  if (path === '/en/faq') {
    const original = faqPattern().exec(payload);
    let answerIndex = 0;
    html = html.replace(/(<div class="paragraph text-golden max-w-4xl space-y-4 pb-8">)[\s\S]*?<\/div>/g,
      (match, opening) => {
        const item = faqItems[answerIndex++];
        return item ? opening + '<p><span>' + item.answer + '</span></p></div>' : match;
      });
    if (original) JSON.parse(original[3]).forEach(({ question }, i) => {
      html = html.replaceAll(question.replaceAll('&', '&amp;').replaceAll("'", '&#x27;'), faqItems[i].question);
    });
  }
  if (path === '/en/privacy-policy') {
    html = html.replace(/(<section class="bg-sand text-golden"><div class="wrapper py-20 max-md:py-10"><div class="mx-auto w-2\/3 space-y-2 max-lg:w-full">)[\s\S]*?(<\/div><\/div><\/section>)/,
      '$1' + privacyHtml() + '$2');
  }
  return html.replace(/href="https:\/\/www\.awwwards\.com\/sites\/belgrade-arbor\/?"/gi, 'href="/en"');
}

export function replaceReleasePayload(text) {
  return text.replace(faqPattern(), (_, first, second) => first + 'Answers about our North Texas properties and how to get in touch.' + second + JSON.stringify(faqItems))
    .replace(/("PrivacyPolicy":\{"heading":")(Privacy policy|Politika privatnosti)(","content":)"\$[0-9a-f]+"/g,
      (_, first, heading, last) => first + heading + last + JSON.stringify(privacyContent.map(([title, body]) => '## ' + title + '\n\n' + body.replace('Info@polaniginvestments.com', '[Info@polaniginvestments.com](mailto:Info@polaniginvestments.com)')).join('\n\n')))
    .replace(/https:\/\/www\.awwwards\.com\/sites\/belgrade-arbor\/?/gi, '/en');
}
