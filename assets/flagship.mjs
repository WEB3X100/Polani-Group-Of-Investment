export const projectArrow = '<svg width="22" height="16" viewBox="0 0 24 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 8h19m-4-4 4 4-4 4"/></svg>';
export const flagshipPath = '/en/projects/mclendon-chisholm';
export const flagshipName = 'McLendon-Chisholm Retail Center';
export const flagshipSummary = 'Our flagship development brings two planned retail buildings totaling 13,500 square feet to SH 205 at FM 550 in McLendon-Chisholm, Texas.';
export const flagshipProject = {
  id: 'mclendon-chisholm', name: flagshipName, address: 'SH 205 at FM 550, McLendon-Chisholm, TX 75032',
  point: [-96.386086, 32.849045], note: 'Flagship development · Marker shows the SH 205/FM 550 intersection.',
  href: flagshipPath, photo: { src: '/__polani/flagship/arrival.webp', alt: 'Illustrative aerial rendering of the proposed McLendon-Chisholm Retail Center' },
};
export const flagshipCard = `<a class="residenceCard polani-plaza-card" href="${flagshipPath}" data-project-phase="planning">
<div class="polani-plaza-card-media"><img src="/__polani/flagship/overhead.webp" alt="Overhead site plan showing the angled Building 2 beside Building 1 and their shared parking court" width="1200" height="1200" loading="lazy" decoding="async"></div>
<h3 class="heading-2">${flagshipName}</h3><p class="paragraph">Flagship development · SH 205 at FM 550</p>
<dl class="plaza-card-facts"><div><dt>Project status</dt><dd>Site plan approved</dd></div><div><dt>Planned floor area</dt><dd>13,500 SF</dd></div></dl><span class="polani-plaza-card-more">See more ${projectArrow}</span></a>`;
export const flagshipInner = `<div class="tara-detail-layout">
<a class="tara-detail-back" href="/en/residences#Picker">${projectArrow} Back</a>
<header class="tara-detail-heading"><p class="kicker">Flagship development</p><h1 class="heading-1">${flagshipName}</h1></header>
<figure class="tara-detail-figure"><model-viewer class="flagship-model" src="/__polani/flagship/site.glb" poster="/__polani/flagship/arrival.webp" camera-controls touch-action="pan-y" shadow-intensity=".75" environment-image="neutral" camera-orbit="24deg 60deg 115%" field-of-view="32deg" alt="Interactive model of the two McLendon retail buildings and shared parking court"></model-viewer><figcaption>Drag to rotate · Illustrative site model</figcaption></figure>
<div class="tara-detail-copy"><dl class="tara-detail-metrics"><div><dt>Planned retail area</dt><dd>13,500 SF</dd></div><div><dt>Site area</dt><dd>1.5 acres</dd></div><div><dt>Building 1</dt><dd>11,000 SF</dd></div><div><dt>Building 2</dt><dd>2,500 SF</dd></div><div><dt>Planned parking</dt><dd>66 spaces</dd></div></dl>
<p class="paragraph tara-detail-description">At the junction of State Highway 205 and FM 550, the proposed center pairs a long retail frontage with a smaller neighboring shell. Both face a shared parking court. The shells can be divided to suit tenants. Target uses include restaurant or café, medical or dental, salon, quick-service food, pet services or tutoring, and fitness. Contact leasing for current space and terms.</p>
<div class="tara-detail-actions"><a class="tara-detail-request" href="/en/3d?view=retail">Explore in 3D →</a><a class="link" href="/en/contact?project=mclendon-chisholm">Inquire</a></div></div></div>
<div class="public-text"><h2 class="heading-2">The site plan</h2><p class="paragraph">Building 2 sits on the FM 550 side of the parking court. Building 1 extends along its back edge. The deck identifies the Village of Chisholm nearby and a 7-Eleven across the intersection. Surrounding buildings are illustrative.</p><a href="/__polani/flagship/plan.webp"><img loading="lazy" width="100%" src="/__polani/flagship/plan.webp" alt="Civil site plan showing both retail shells, access and parking"></a>
<figure><img loading="lazy" width="100%" src="/__polani/flagship/court.webp" alt="Illustrative view across the parking court toward both storefronts"><figcaption>Proposed storefronts · illustrative rendering</figcaption></figure><a class="link" href="/en/3d?view=map#flagship">View portfolio map →</a></div>`;
export const flagshipDetail = `<main id="page-content"><section class="tara-detail">${flagshipInner}</section></main>`;
