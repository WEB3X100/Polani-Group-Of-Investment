(() => {
  const panel = document.querySelector('#portfolio-returns');
  const find = (selector) => panel.querySelector(selector);
  const close = find('.returns-close');
  const cards = [...document.querySelectorAll('[data-property-name]')];
  const periods = [...panel.querySelectorAll('[data-years]')];
  const chart = find('#returns-chart');
  const legend = find('#returns-legend');
  const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
  const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
  const day = 86400000;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  let records = null;
  let loadFailed = false;
  let request = null;
  let property = cards[0];
  let opener = null;
  let years = '1';
  let displayed = null;

  function parseSeries(series) {
    if (!Array.isArray(series) || series.length < 2) return null;
    const points = series.map(point => ({
      date: point?.date,
      time: /^\d{4}-\d{2}-\d{2}$/.test(point?.date) ? Date.parse(point.date + 'T00:00:00Z') : NaN,
      value: point?.value
    }));
    const ordered = points.every((p, i) =>
      Number.isFinite(p.time) && new Date(p.time).toISOString().slice(0, 10) === p.date &&
      Number.isFinite(p.value) && p.value >= -100 &&
      (i === 0 || p.time > points[i - 1].time)
    );
    return ordered && points[0].value === 0 ? points : null;
  }

  function selectRecord() {
    const entry = records?.[property.dataset.returnsProperty]?.[years];
    if (entry?.publicationApproved !== true || !entry.basis || !entry.source) return null;
    const points = parseSeries(entry.series);
    if (!points) return null;
    const elapsedDays = (points.at(-1).time - points[0].time) / day;
    if (Math.abs(elapsedDays - Number(years) * 365.2425) > 7) return null;

    const peer = entry.benchmark;
    const comparison = peer?.publicationApproved === true && peer.name && peer.source && peer.basis === entry.basis
      ? parseSeries(peer.series)
      : null;
    const comparable = comparison?.length === points.length &&
      comparison.every((point, i) => point.date === points[i].date);
    return {
      points,
      comparison: comparable ? comparison : null,
      name: property.dataset.propertyName,
      benchmarkName: comparable ? peer.name : '',
      source: entry.source,
      benchmarkSource: comparable ? peer.source : '',
      basis: entry.basis
    };
  }

  function sampleRecord() {
    const months = [0, 12, 24, 36, 48, 60, 72, 84, 96, 108, 111, 114, 117, 120];
    const startMonth = 120 - Number(years) * 12;
    const series = values => {
      const baseline = values[months.indexOf(startMonth)];
      return months.flatMap((month, i) => month < startMonth ? [] : [{
        time: Date.UTC(2016, month, 1),
        value: (values[i] - baseline) * 100 / (100 + baseline)
      }]);
    };
    return {
      points: series([0, 9, 17, 11, 26, 40, 51, 48, 65, 70, 72, 77, 75, 84]),
      comparison: series([0, 6, 12, 15, 23, 26, 34, 38, 42, 47, 49, 50, 51, 53]),
      name: 'Sample property',
      benchmarkName: 'Sample benchmark'
    };
  }

  function addCalendarMonths(time, months) {
    const date = new Date(time);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const dayOfMonth = date.getUTCDate();
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const targetMonth = month + months;
    const targetLastDay = new Date(Date.UTC(year, targetMonth + 1, 0)).getUTCDate();
    const targetDay = dayOfMonth === lastDay ? targetLastDay : Math.min(dayOfMonth, targetLastDay);
    return Date.UTC(year, targetMonth, targetDay);
  }

  function calendarTicks(start, finish) {
    if (years === '5') {
      const firstYear = new Date(start).getUTCFullYear();
      const lastYear = new Date(finish).getUTCFullYear();
      return Array.from({ length: lastYear - firstYear + 1 }, (_, i) => Date.UTC(firstYear + i, 0, 1))
        .filter(time => time >= start && time <= finish);
    }

    const months = years === '1' ? 3 : 30;
    return [start, ...[1, 2, 3].map(i => addCalendarMonths(start, i * months)), finish];
  }

  function drawChart() {
    const width = chart.clientWidth || 640;
    const height = 250;
    const left = 48;
    const right = width - 24;
    const top = 35;
    const bottom = 191;
    const compactJanuaryLabels = years === '5' && width < 350;
    chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
    chart.setAttribute('aria-label', displayed
      ? `${displayed.name} cumulative return over ${years} ${years === '1' ? 'year' : 'years'}${displayed.comparison ? ' with a comparable benchmark' : ''}`
      : 'Return chart awaiting verified data');
    chart.replaceChildren();

    function draw(tag, attrs, label) {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      if (label) node.textContent = label;
      chart.append(node);
    }

    function line(x1, y1, x2, y2, className) {
      draw('line', { x1, y1, x2, y2, class: className });
    }

    draw('text', { x: 0, y: 17 }, 'Return (%)');
    const timeLabel = displayed && compactJanuaryLabels ? 'Time (January 1)' : 'Time';
    draw('text', { x: (left + right) / 2, y: 243, 'text-anchor': 'middle' }, timeLabel);
    line(left, top, left, bottom, 'axis');
    line(left, bottom, right, bottom, 'axis');

    if (!displayed) {
      for (let i = 0; i < 4; i++) {
        const y = top + (bottom - top) * i / 4;
        line(left, y, right, y, 'grid');
      }
      return;
    }

    const { points, comparison } = displayed;
    const values = [...points, ...(comparison ?? [])].map(point => point.value);
    const lower = Math.min(0, ...values);
    const upper = Math.max(0, ...values);
    const gridStep = Math.max(1, Math.ceil((upper - lower) / 4));
    const floor = gridStep * Math.floor(lower / gridStep);
    const ceiling = Math.max(floor + gridStep, gridStep * Math.ceil(upper / gridStep));
    const start = points[0].time;
    const finish = points.at(-1).time;
    const x = time => left + (time - start) * (right - left) / (finish - start);
    const y = value => bottom - (value - floor) * (bottom - top) / (ceiling - floor);

    for (let value = floor; value <= ceiling; value += gridStep) {
      line(left, y(value), right, y(value), value === 0 ? 'axis' : 'grid');
      draw('text', { x: left - 6, y: y(value) + 4, 'text-anchor': 'end' }, String(value));
    }

    calendarTicks(start, finish).forEach(time => {
      const year = new Date(time).getUTCFullYear();
      const label = compactJanuaryLabels ? String(year) : width < 420
        ? `${monthName.format(time)} ’${String(year).slice(-2)}`
        : `${monthName.format(time)} ${year}`;
      const position = x(time);
      line(position, bottom, position, bottom + 5, 'axis');
      draw('text', { x: position, y: 216, 'text-anchor': 'middle', class: 'date-tick' }, label);
    });

    function plot(series, className) {
      const vertices = series.map(point => `${x(point.time)},${y(point.value)}`).join(' ');
      draw('polyline', { points: vertices, class: className });
    }
    const area = points.map(point => `${x(point.time)},${y(point.value)}`).join(' ');
    draw('polygon', { points: `${left},${y(0)} ${area} ${right},${y(0)}`, class: 'property-area' });
    if (comparison) plot(comparison, 'benchmark-line');
    plot(points, 'property-line');
    draw('circle', { cx: right, cy: y(points.at(-1).value), r: 3.5, class: 'property-endpoint' });
  }

  function format(value, unit = '%') {
    if (value == null) return '—';
    const rounded = Math.round(value * 10) / 10;
    const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
    return sign + Math.abs(rounded).toFixed(1) + unit;
  }

  function writeMetric(selector, value, unit) {
    const element = find(selector);
    element.textContent = format(value, unit);
    element.classList.toggle('positive', Math.round(value * 10) > 0);
    element.classList.toggle('negative', Math.round(value * 10) < 0);
  }

  function updateTable() {
    const body = find('#returns-values');
    body.replaceChildren();
    if (!displayed) return;
    displayed.points.forEach((point, i) => {
      const row = document.createElement('tr');
      [fullDate.format(point.time), format(point.value), format(displayed.comparison?.[i].value)].forEach((value, cell) => {
        const element = document.createElement(cell === 0 ? 'th' : 'td');
        if (cell === 0) element.scope = 'row';
        element.textContent = value;
        row.append(element);
      });
      body.append(row);
    });
  }

  function update() {
    const verified = selectRecord();
    const sample = local && !verified && (records !== null || loadFailed);
    displayed = sample ? sampleRecord() : verified;
    const value = displayed?.points.at(-1).value;
    const peer = displayed?.comparison?.at(-1).value;
    writeMetric('#return-value', value);
    writeMetric('#return-benchmark-value', peer);
    writeMetric('#return-spread', peer == null ? null : value - peer, ' pp');
    find('#returns-empty').hidden = !!displayed;
    find('#returns-data').hidden = !displayed;
    legend.hidden = !displayed;
    legend.replaceChildren();
    const name = property.dataset.propertyName;
    find('#returns-heading').textContent = name;
    find('#returns-empty').textContent = loadFailed ? 'Return data could not load' : records === null ? 'Loading return data' : 'Awaiting verified returns';
    find('#returns-sample-label').hidden = !sample;
    if (displayed) {
      [displayed.name, displayed.benchmarkName].filter(Boolean).forEach((label, i) => {
        const item = document.createElement('li');
        if (i === 1) item.className = 'comparable';
        item.textContent = label;
        legend.append(item);
      });
    }
    find('#returns-status').textContent = sample
      ? `${fullDate.format(displayed.points[0].time)} to ${fullDate.format(displayed.points.at(-1).time)}.`
      : displayed
      ? `${fullDate.format(displayed.points[0].time)} to ${fullDate.format(displayed.points.at(-1).time)}. ${displayed.basis}. Property source: ${displayed.source}. ${displayed.comparison ? 'Comparison source: ' + displayed.benchmarkSource + '.' : 'Comparable return unavailable for this period.'}`
      : loadFailed ? 'Close and reopen this property to retry.'
      : records === null ? ''
      : `${years}-year returns for ${name} are pending verification.`;
    updateTable();
    drawChart();
  }

  periods.forEach(button => {
    button.addEventListener('click', () => {
      years = button.dataset.years;
      periods.forEach(control => control.setAttribute('aria-pressed', String(control === button)));
      update();
    });
  });
  function openProperty(trigger) {
    property = cards.find(card => card.dataset.returnsProperty === trigger.dataset.returnsProperty);
    opener = trigger;
    years = '1';
    periods.forEach(control => control.setAttribute('aria-pressed', String(control.dataset.years === years)));
    find('#returns-photo-link').href = property.dataset.propertyPhoto;
    panel.showModal();
    panel.scrollTop = 0;
    if (records === null && !request) {
      loadFailed = false;
      request = fetch('portfolio-returns.json', { cache: 'no-cache' })
        .then(response => {
          if (!response.ok) throw new Error('Return data unavailable');
          return response.json();
        })
        .then(data => {
          if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid return data');
          records = data;
        })
        .catch(() => { loadFailed = true; })
        .finally(() => {
          request = null;
          if (panel.open) update();
        });
    }
    update();
  }

  close.addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => {
    if (event.target !== panel) return;
    const bounds = panel.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
  });
  panel.addEventListener('close', () => {
    if (location.hash === '#portfolio-returns') history.replaceState(null, '', '#portfolio');
    opener?.focus({ preventScroll: true });
  });
  document.querySelectorAll('[data-returns-property]').forEach(trigger => {
    trigger.addEventListener('click', () => openProperty(trigger));
  });
  const openFromHash = () => {
    if (!panel.open && location.hash === '#portfolio-returns') {
      document.querySelector('#portfolio').scrollIntoView({ behavior: 'instant' });
      openProperty(cards[0]);
    }
  };
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
  const redraw = () => { if (panel.open) drawChart(); };
  if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(chart);
  else window.addEventListener('resize', redraw);
})();
