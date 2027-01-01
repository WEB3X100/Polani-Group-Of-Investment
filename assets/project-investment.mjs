export const milestones = [
  { id: 'land', label: 'Land acquisition', share: 20 },
  { id: 'planning', label: 'Planning & approvals', share: 10 },
  { id: 'foundation', label: 'Foundation', share: 20 },
  { id: 'structure', label: 'Structural development', share: 25 },
  { id: 'finishing', label: 'Finishing & completion', share: 20 },
  { id: 'handover', label: 'Final handover', share: 5 },
];

export const example = { cost: 5_500_000, commitment: 550_000, returnRate: 12, lots: 4 };
export const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
export const compactDollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1,
});
const percentage = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 });

export function calculateScenario(phaseId, phaseProgress, commitment, returnRate) {
  const current = milestones.findIndex(({ id }) => id === phaseId);
  const completion = current < 0 ? 100
    : milestones.slice(0, current).reduce((sum, { share }) => sum + share, 0)
      + milestones[current].share * phaseProgress / 100;
  let cumulativeShare = 0;
  let previousAmount = 0;
  const allocations = milestones.map(({ share }) => {
    cumulativeShare += share;
    const cumulativeAmount = Math.round(commitment * cumulativeShare / 100);
    const allocation = cumulativeAmount - previousAmount;
    previousAmount = cumulativeAmount;
    return allocation;
  });
  const funded = current < 0
    ? commitment
    : allocations.slice(0, current).reduce((sum, amount) => sum + amount, 0)
      + Math.round(allocations[current] * phaseProgress / 100);
  const profit = Math.round(commitment * returnRate / 100);
  return { allocations, completion, funded, remaining: commitment - funded, profit, distribution: commitment + profit };
}

function initializeCalculator(panel) {
  if (panel.dataset.ready) return;
  panel.dataset.ready = 'true';
  const select = (name) => panel.querySelector('[name="' + name + '"]');
  const output = (name) => panel.querySelector('[data-output="' + name + '"]');
  const filter = select('project-phase');
  const phase = select('scenario-phase');
  const progress = select('phase-progress');
  const commitment = select('commitment');
  const returnRate = select('total-return');
  const rows = [...panel.querySelectorAll('[data-milestone]')];
  const layout = panel.closest('.polani-project-picker-layout');
  const projects = [...layout.querySelectorAll('[data-project-phase]')];
  const empty = layout.querySelector('[data-project-empty]');

  function filterProjects() {
    let count = 0;
    for (const card of projects) {
      const matches = filter.value === 'all' || card.dataset.projectPhase === filter.value;
      card.hidden = !matches;
      if (matches) count++;
    }
    empty.hidden = count > 0;
    output('count').textContent = count + (count === 1 ? ' project' : ' projects');
  }

  function updateScenario() {
    progress.disabled = phase.value === 'completed';
    const phaseProgress = progress.disabled ? 100 : progress.valueAsNumber;
    output('progress').textContent = phaseProgress + '%';
    const valid = commitment.validity.valid && returnRate.validity.valid;
    output('validation').hidden = valid;
    const results = calculateScenario(phase.value, phaseProgress,
      valid ? commitment.valueAsNumber : 0, valid ? returnRate.valueAsNumber : 0);
    output('completion').textContent = percentage.format(results.completion / 100);
    const status = (id) => {
      if (phase.value === 'completed') return 'complete';
      if (id === phase.value) return 'current';
      const current = milestones.findIndex((milestone) => milestone.id === phase.value);
      return milestones.findIndex((milestone) => milestone.id === id) < current ? 'complete' : 'upcoming';
    };
    rows.forEach((row, index) => {
      const stage = status(row.dataset.milestone);
      row.dataset.stage = stage;
      row.querySelector('[data-allocation]').textContent = valid ? dollars.format(results.allocations[index]) : '—';
      if (stage === 'current') row.setAttribute('aria-current', 'step');
      else row.removeAttribute('aria-current');
    });
    for (const name of ['funded', 'remaining', 'profit', 'distribution']) {
      output(name).textContent = valid ? dollars.format(results[name]) : '—';
    }
    output('commitment').textContent = valid ? compactDollars.format(commitment.valueAsNumber) : '—';
  }

  filter.addEventListener('change', filterProjects);
  panel.addEventListener('input', (event) => {
    if (event.target !== filter) updateScenario();
  });
  filterProjects();
  updateScenario();
}

if (typeof document !== 'undefined') {
  const selector = '[data-phase-calculator]';
  document.querySelectorAll(selector).forEach(initializeCalculator);
  if (!document.querySelector('.public-site')) {
    // Next can insert a picker on a client navigation. Ignore routine text updates
    // from animations and the calculator's own output.
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(selector)) initializeCalculator(node);
        else if (node.childElementCount) node.querySelectorAll(selector).forEach(initializeCalculator);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  document.addEventListener('click', async (event) => {
    const share = event.target.closest('.tara-detail-share');
    if (!share) return;
    const status = share.parentElement.querySelector('[data-share-status]');
    try {
      await navigator.clipboard.writeText(location.href);
      share.textContent = 'Link copied';
      status.textContent = 'Project link copied to clipboard.';
    } catch {
      share.textContent = 'Copy unavailable';
      status.textContent = 'Copy the project link from the address bar.';
    }
    setTimeout(() => { share.textContent = 'Share'; }, 2500);
  });
}
