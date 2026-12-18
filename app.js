(() => {
  const data = window.tuitionData;
  const form = document.querySelector('#filters');
  const region = document.querySelector('#region');
  const regions = [...new Set(data.map(row => row.region))].sort((a, b) => a.localeCompare(b, 'ko'));
  const number = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const signed = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  const percent = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const get = id => document.getElementById(id);

  for (const name of regions) region.add(new Option(name, name));

  function summarize(rows) {
    const totals = { n: 0, previous: 0, current: 0, up: 0, down: 0 };
    for (const row of rows) {
      for (const key of Object.keys(totals)) totals[key] += row[key];
    }
    if (!totals.n) return totals;
    return {
      ...totals,
      previous: totals.previous / totals.n / 10000,
      current: totals.current / totals.n / 10000,
      delta: (totals.current - totals.previous) / totals.n / 10000,
      rate: (totals.current / totals.previous - 1) * 100,
    };
  }

  function makeBars(row, max) {
    return [['old', row.previous, '2025년'], ['new', row.current, '2026년']].map(([style, value, year]) =>
      `<div class="bar-line"><div class="bar-track" aria-hidden="true"><span class="bar period-${style}" style="--w:${value / max * 100}%"></span></div><span aria-label="${year} ${number.format(value)}만 원">${number.format(value)}</span></div>`
    ).join('');
  }

  function renderRegions(grouped, selected) {
    const chart = get('chart');
    if (!grouped.length) {
      chart.innerHTML = '<p class="empty">선택한 조건에 비교 대상이 없어요.</p>';
      return;
    }
    const max = Math.ceil(Math.max(...grouped.flatMap(row => [row.previous, row.current])) / 100) * 100;
    chart.innerHTML = grouped.map(row => `
      <div class="chart-row">
        <button class="region-button" type="button" data-region="${row.region}" aria-pressed="${selected === row.region}">
          ${row.region}<small>${row.n}곳</small>
        </button>
        <div>${makeBars(row, max)}</div>
        <span class="change ${row.rate < 0 ? 'negative' : ''}">${percent.format(row.rate)}%</span>
      </div>`
    ).join('');
  }

  function renderMovement(summary) {
    const groups = [
      ['상승', 'up', summary.up],
      ['동일', 'flat', summary.n - summary.up - summary.down],
      ['하락', 'down', summary.down],
    ];
    get('movement-bar').innerHTML = groups.map(([, style, count]) =>
      `<span class="${style}" style="--w:${summary.n ? count / summary.n * 100 : 0}%"></span>`
    ).join('');
    get('movement-list').innerHTML = groups.map(([label, style, count]) =>
      `<div><dt><i class="legend-dot ${style}"></i> ${label}</dt><dd>${summary.n ? `${count}곳 <small>(${number.format(count / summary.n * 100)}%)</small>` : '—'}</dd></div>`
    ).join('');
  }

  function render() {
    const type = form.elements.schoolType.value;
    const selected = region.value;
    const filtered = data.filter(row => (type === 'all' || type === row.type) && (selected === 'all' || selected === row.region));
    const summary = summarize(filtered);
    const grouped = (selected === 'all' ? regions : [selected]).map(name => ({
      region: name,
      ...summarize(filtered.filter(row => row.region === name)),
    })).filter(row => row.n).sort((a, b) => b.rate - a.rate);

    get('filter-status').textContent = `${type === 'all' ? '전체 설립유형' : type} · ${selected === 'all' ? '전체 지역' : selected} · ${summary.n}곳`;
    get('count').textContent = summary.n;
    get('previous').textContent = summary.n ? number.format(summary.previous) : '—';
    get('current').textContent = summary.n ? number.format(summary.current) : '—';
    get('rate').textContent = summary.n ? `${percent.format(summary.rate)}%` : '—';
    get('difference').textContent = summary.n ? `${signed.format(summary.delta)}만 원` : '비교 대상 없음';
    renderRegions(grouped, selected);
    renderMovement(summary);
  }

  form.addEventListener('change', render);
  form.addEventListener('reset', () => setTimeout(render, 0));
  get('chart').addEventListener('click', event => {
    const button = event.target.closest('[data-region]');
    if (!button) return;
    region.value = region.value === button.dataset.region ? 'all' : button.dataset.region;
    render();
    region.focus({ preventScroll: true });
  });

  const sources = {
    video: './tuition-motion.mp4',
    pdf: './tuition-report.pdf',
  };
  const video = get('tuition-video');
  const pdf = get('tuition-pdf');
  const openMedia = get('open-media');
  const tabs = [get('video-tab'), get('pdf-tab')];
  video.src = sources.video;

  function selectMedia(tab) {
    const key = tab === tabs[0] ? 'video' : 'pdf';
    for (const item of tabs) {
      item.setAttribute('aria-selected', item === tab);
      item.tabIndex = item === tab ? 0 : -1;
      get(item.getAttribute('aria-controls')).hidden = item !== tab;
    }
    if (key === 'pdf') {
      video.pause();
      if (!pdf.getAttribute('src')) pdf.src = sources.pdf;
    }
    openMedia.href = sources[key];
    openMedia.textContent = key === 'pdf' ? 'PDF 새 창에서 열기 ↗' : '영상 새 창에서 열기 ↗';
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectMedia(tab));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[1] : tabs[1 - index];
      selectMedia(next);
      next.focus();
    });
  });

  selectMedia(tabs[0]);
  render();
})();
