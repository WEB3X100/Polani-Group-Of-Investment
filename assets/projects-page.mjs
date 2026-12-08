import { milestones, example, dollars, compactDollars, calculateScenario } from './project-investment.mjs';

export const projectsPath = '/en/residences';
export const taraPath = projectsPath + '/a-1-01';
export const projectEmail = 'Info@polaniginvestments.com';
export const taraInquire = '/en/contact?project=tara-farms';
export const projectsHeroImage = '/__polani/projects-hero.webp';
export const projectsHeroMobileImage = '/__polani/projects-hero-mobile.webp';
export const taraStudioImage = '/__polani/tara-farms-cutout.webp';
export const taraStudioMobileImage = '/__polani/tara-farms-cutout-mobile.webp';
export const footerImage = '/__polani/footer-landscape.webp';
export const taraDescription = 'Tara Farms Plaza is a neighborhood retail center on North Powell Parkway in Anna, Texas. Its brick storefronts face a shared parking court and house a mix of shops, local services, and a fitness club.';
export const projectsDescription = 'Explore Polani’s North Texas developments, beginning with Tara Farms Plaza. Find project details and model an investment across development phases.';
export const projectsHeroCopy = 'Explore our North Texas developments and build an illustrative investment scenario, one phase at a time.';

const arrow = '<svg width="22" height="16" viewBox="0 0 24 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 8h19m-4-4 4 4-4 4"/></svg>';
const options = milestones.map(({ id, label }) => '<option value="' + id + '">' + label.replaceAll('&', '&amp;') + '</option>').join('');
const defaultScenario = calculateScenario('structure', 50, example.commitment, example.returnRate);
const initialValues = ['funded', 'remaining', 'profit', 'distribution'];
const labels = {
  funded: 'Capital funded so far', remaining: 'Remaining commitment',
  profit: 'Projected gross profit', distribution: 'Projected total payout',
};
const phasesMarkup = milestones.map(({ id, label, share }, index) => `
  <li data-milestone="${id}" data-stage="${index < 3 ? 'complete' : index === 3 ? 'current' : 'upcoming'}"${index === 3 ? ' aria-current="step"' : ''}>
    <span>${label.replaceAll('&', '&amp;')}</span>
    <strong data-allocation>${dollars.format(defaultScenario.allocations[index])}</strong>
    <span class="phase-allocation-bar" aria-hidden="true"><span style="width:${share * 4}%"></span></span>
    <span class="phase-share">${share}%</span>
  </li>`).join('');

const calculator = `
  <div class="phase-panel" data-phase-calculator>
    <div class="phase-filter-row">
      <label>Filter projects by phase<select name="project-phase"><option value="all">All phases</option>${options}<option value="completed">Completed</option></select></label>
      <span data-output="count" role="status">1 project</span>
    </div>
    <h2 class="heading-2">Phase investment calculator</h2>
    <p class="phase-intro">Illustrative scenario in USD</p>
    <dl class="phase-headline">
      <div><dt>Total project cost</dt><dd>${compactDollars.format(example.cost)}</dd></div>
      <div><dt>Individual commitment</dt><dd data-output="commitment">${compactDollars.format(example.commitment)}</dd></div>
    </dl>
    <div class="phase-fields">
      <label>Scenario phase<select name="scenario-phase">${options.replace('value="structure"', 'value="structure" selected')}<option value="completed">Completed</option></select></label>
      <label class="phase-progress">Phase completed <output data-output="progress">50%</output><input name="phase-progress" type="range" min="0" max="100" step="1" value="50" aria-label="Percent of selected phase completed"></label>
      <label>Commitment (USD)<input name="commitment" type="number" min="1" max="${example.cost}" step="1" value="${example.commitment}" required inputmode="numeric"></label>
      <label>Target total ROI (%)<input name="total-return" type="number" min="-100" max="100" step="0.1" value="${example.returnRate}" required inputmode="decimal"></label>
    </div>
    <p class="phase-error" data-output="validation" role="status" hidden>Enter a whole-dollar commitment from $1 to $5,500,000 and a total ROI from −100% to 100%.</p>
    <ol class="phase-schedule" aria-label="Illustrative funding schedule">${phasesMarkup}</ol>
    <dl class="phase-results" aria-live="polite">
      <div><dt>Modeled project completion</dt><dd data-output="completion">${defaultScenario.completion}%</dd></div>
      ${initialValues.map((name) => '<div><dt>' + labels[name] + '</dt><dd data-output="' + name + '">' + dollars.format(defaultScenario[name]) + '</dd></div>').join('')}
    </dl>
    <p class="phase-availability"><strong>${example.lots} open lots</strong> in this example</p>
    <p class="phase-assumptions">Completion is weighted by the funding schedule. Earlier phases are fully funded. Payout includes the original commitment. Example costs, lots and returns exclude fees and taxes.</p>
    <a class="tara-detail-request phase-inquiry" href="${taraInquire}">Submit an inquiry ${arrow}</a>
  </div>`;

export const pickerMarkup = `
  <div class="polani-project-picker-layout">
    ${calculator}
    <div class="polani-project-results">
      <a class="residenceCard polani-plaza-card" href="${taraPath}" data-project-phase="completed">
        <div class="polani-plaza-card-media"><img src="/__polani/tara-farms-site-plan.webp" alt="Illustrative overhead site plan of Tara Farms Plaza and its parking court" width="800" height="800" loading="lazy" decoding="async"></div>
        <h3 class="heading-2">Tara Farms Plaza</h3>
        <p class="paragraph">2513 N Powell Pkwy, Anna, TX 75409</p>
        <dl class="plaza-card-facts"><div><dt>Project status</dt><dd>Completed</dd></div><div><dt>Property type</dt><dd>Neighborhood retail</dd></div></dl>
        <span class="polani-plaza-card-more">See more ${arrow}</span>
      </a>
      <p class="phase-empty" data-project-empty hidden>No listed projects are in this phase. Choose All phases to see Tara Farms Plaza.</p>
    </div>
  </div>`;

const taraMetrics = [
  ['Total floor area', 'XX m²'], ['Project status', 'Completed'],
  ['Completion time', 'XX months'], ['Initial investment', '$XX'],
  ['Return on investment', 'XX%'],
];

export const taraMarkup = `
  <div class="tara-detail-layout">
    <a class="tara-detail-back" href="${projectsPath}#Picker" aria-label="Back to projects">${arrow} Back</a>
    <div class="tara-detail-heading"><span class="kicker tara-detail-label">Project</span><h1 class="heading-1">Tara Farms Plaza</h1></div>
    <figure class="tara-detail-figure"><picture><source media="(max-width: 54rem)" srcset="${taraStudioMobileImage}"><img src="${taraStudioImage}" alt="Illustrative aerial model of Tara Farms Plaza, showing its brick storefronts, flat roof, and parking court" width="1536" height="1024" fetchpriority="high" decoding="async"></picture><figcaption>Illustrative aerial projection</figcaption></figure>
    <div class="tara-detail-copy">
      <dl class="tara-detail-metrics">${taraMetrics.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('')}</dl>
      <p class="paragraph tara-detail-description">${taraDescription}</p>
      <div class="tara-detail-actions"><a class="tara-detail-request" href="${taraInquire}">Submit a request ${arrow}</a><button type="button" class="tara-detail-share link">Share</button><span class="project-sr-only" role="status" data-share-status></span></div>
    </div>
  </div>`;

export const footerMarkup = `
  <a class="polani-signature-brand" href="/">Polani Group of Investments</a>
  <span class="polani-signature-rule" aria-hidden="true"></span>
  <small>© ${new Date().getFullYear()} Polani Group of Investments. All rights reserved.</small>`;

export const heroPicture = (className = '') => `<picture class="${className}"><source media="(max-width: 48rem)" srcset="${projectsHeroMobileImage}"><img src="${projectsHeroImage}" alt="" width="1672" height="941" fetchpriority="high" decoding="async"></picture>`;

export const projectsHeroMarkup = `
  ${heroPicture('projects-hero-photo')}
  <div class="projects-hero-text"><h1 class="hero">Projects</h1><p class="paragraph">${projectsHeroCopy}</p></div>
  <a class="projects-hero-jump" href="#Picker" aria-label="Browse projects and open the investment calculator">${arrow}</a>`;
