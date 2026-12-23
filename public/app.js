(function () {

  let _plateBadgeIdx = 0;

  const LAT_CYR = { A:'А',B:'Б',V:'В',G:'Г',D:'Д',Đ:'Ђ',E:'Е',Ž:'Ж',Z:'З',I:'И',J:'Ј',K:'К',L:'Л',M:'М',N:'Н',O:'О',P:'П',R:'Р',S:'С',T:'Т',Ć:'Ћ',U:'У',F:'Ф',H:'Х',C:'Ц',Č:'Ч',Š:'Ш' };
  function toCyrillic(str) { return str.split('').map(c => LAT_CYR[c] || c).join(''); }

  function makeGrbSvg(uid) {
    const cp = `sc-${uid}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 72" class="plate-grb">
      <defs><clipPath id="${cp}"><path d="M30 68 C12 56 3 42 3 26 L3 5 L57 5 L57 26 C57 42 48 56 30 68Z"/></clipPath></defs>
      <path d="M30 68 C12 56 3 42 3 26 L3 5 L57 5 L57 26 C57 42 48 56 30 68Z" fill="#C8102E" stroke="#111" stroke-width="2"/>
      <rect x="3" y="5" width="54" height="63" fill="#C8102E" clip-path="url(#${cp})"/>
      <rect x="27" y="5" width="6" height="63" fill="#fff" clip-path="url(#${cp})"/>
      <rect x="3" y="31" width="54" height="6" fill="#fff" clip-path="url(#${cp})"/>
      <text x="15" y="19" font-size="18" font-family="serif" font-weight="bold" fill="#fff" text-anchor="middle" dominant-baseline="central" clip-path="url(#${cp})">С</text>
      <text x="45" y="19" font-size="18" font-family="serif" font-weight="bold" fill="#fff" text-anchor="middle" dominant-baseline="central" clip-path="url(#${cp})">С</text>
      <text x="15" y="51" font-size="18" font-family="serif" font-weight="bold" fill="#fff" text-anchor="middle" dominant-baseline="central" clip-path="url(#${cp})">С</text>
      <text x="45" y="51" font-size="18" font-family="serif" font-weight="bold" fill="#fff" text-anchor="middle" dominant-baseline="central" clip-path="url(#${cp})">С</text>
    </svg>`;
  }

  function renderPlateBadge(plate) {
    const uid = ++_plateBadgeIdx;
    const match = plate.match(/^([A-ZŠĐČĆŽ]{1,3})(\d+)([A-ZŠĐČĆŽ]{0,3})$/);
    if (!match) {
      return `<span class="plate-badge"><span class="plate-body"><span class="plate-num">${plate}</span></span></span>`;
    }
    const [, city, digits, suffix] = match;
    const numDisplay = suffix ? `${digits}-${suffix}` : digits;
    const cityCyr = toCyrillic(city);
    return `<span class="plate-badge">
      <span class="plate-left"><span class="plate-country">SRB</span></span>
      <span class="plate-body">
        <span class="plate-city">${city}</span>
        <span class="plate-mid">
          ${makeGrbSvg(uid)}
          <span class="plate-city-cyr">${cityCyr}</span>
        </span>
        <span class="plate-num">${numDisplay}</span>
      </span>
    </span>`;
  }

  // --- Odjava banner ---
  if (location.search.includes('odjava=ok')) {
    document.getElementById('odjava-banner').style.display = 'block';
  }

  // --- Views ---
  const homeView = document.getElementById('home-view');
  const dashboardView = document.getElementById('dashboard-view');
  const formSection = document.getElementById('form-section');
  const btnLogout = document.getElementById('btn-logout');

  function showView(name) {
    homeView.style.display = name === 'home' ? '' : 'none';
    dashboardView.style.display = name === 'dashboard' ? '' : 'none';
    if (name === 'home') formSection.style.display = 'none';
  }

  // Toggle registracione forme
  document.getElementById('btn-show-register').addEventListener('click', () => {
    formSection.style.display = '';
    formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('btn-hide-register').addEventListener('click', () => {
    formSection.style.display = 'none';
  });

  // --- Auth state ---
  async function checkAuth() {
    const res = await fetch('/api/auth/me');
    const { user } = await res.json();

    if (user) {
      btnLogout.style.display = '';
      showView('dashboard');
      loadDashboard();
    } else {
      btnLogout.style.display = 'none';
      showView('home');
    }
  }

  btnLogout.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    btnLogout.style.display = 'none';
    showView('home');
  });

  // --- Dashboard ---
  const dashboardContent = document.getElementById('dashboard-content');

  async function loadDashboard() {
    dashboardContent.innerHTML = '<div class="check-loading"><div class="spinner"></div> Učitavanje...</div>';
    try {
      const res = await fetch('/api/dashboard');
      const { vehicles } = await res.json();

      if (!vehicles || vehicles.length === 0) {
        dashboardContent.innerHTML = '<p class="empty-state">Nemate registrovanih tablica. Dodajte tablicu da biste aktivirali praćenje.</p>';
        return;
      }

      dashboardContent.innerHTML = vehicles.map((v) => `
        <div class="vehicle-card" data-id="${v.id}">
          <div class="vehicle-header">
            ${renderPlateBadge(v.plate)}
            <span class="vehicle-status ${v.total_debts > 0 ? 'status-debt' : 'status-ok'}">
              ${v.total_debts > 0 ? `❗ ${v.total_debts} zaduženje(a)` : '✅ Nema zaduženja'}
            </span>
            <button class="btn-check-vehicle btn-vehicle-action" data-id="${v.id}">🔍 Proveri</button>
            <button class="btn-toggle-history btn-vehicle-action" data-id="${v.id}">🕐 Istorija</button>
            <button class="btn-delete-vehicle btn-danger-link" data-id="${v.id}" title="Obriši tablicu">✕</button>
          </div>
          <div class="vehicle-history" id="history-${v.id}" style="display:none">
            <div class="history-loading">Učitavanje...</div>
          </div>
        </div>
      `).join('');

      document.querySelectorAll('.btn-toggle-history').forEach((btn) => {
        btn.addEventListener('click', () => toggleHistory(btn.dataset.id, btn));
      });

      document.querySelectorAll('.btn-delete-vehicle').forEach((btn) => {
        btn.addEventListener('click', () => deleteVehicle(btn.dataset.id));
      });

      document.querySelectorAll('.btn-check-vehicle').forEach((btn) => {
        btn.addEventListener('click', () => checkVehicle(btn.dataset.id, btn));
      });
    } catch {
      dashboardContent.innerHTML = '<p class="error-msg">Greška pri učitavanju podataka.</p>';
    }
  }

  async function toggleHistory(vehicleId, btn) {
    const panel = document.getElementById(`history-${vehicleId}`);
    if (panel.style.display !== 'none') {
      panel.style.display = 'none';
      btn.textContent = 'Istorija ▾';
      return;
    }

    panel.style.display = '';
    btn.textContent = 'Istorija ▴';
    panel.innerHTML = '<div class="history-loading">Učitavanje...</div>';

    try {
      const res = await fetch(`/api/dashboard/vehicles/${vehicleId}/debts`);
      const { vehicle, debts } = await res.json();

      if (!debts || debts.length === 0) {
        panel.innerHTML = '<p class="empty-state">Nema evidentirane istorije zaduženja.</p>';
        return;
      }

      panel.innerHTML = debts.map((d) => `
        <div class="debt-entry">
          <div class="debt-entry-header">
            <span class="debt-source">${d.source_name}</span>
            <span class="debt-date">${d.date_found.split('T')[0]}</span>
            <span class="debt-notified">${d.notified ? '✅ Obavešteno' : '⏳ Na čekanju'}</span>
          </div>
          <div class="debt-entry-body">
            Za vozilo ${renderPlateBadge(vehicle.plate)} evidentirano je zaduženje na izvoru <strong>${d.source_name}</strong>.
          </div>
          ${d.source_url ? `<a href="${d.source_url}" target="_blank" rel="noopener" class="debt-portal-link">Otvori zvanični portal →</a>` : ''}
        </div>
      `).join('');
    } catch {
      panel.innerHTML = '<p class="error-msg">Greška pri učitavanju istorije.</p>';
    }
  }

  async function checkVehicle(id, btn) {
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳';
    try {
      const res = await fetch(`/api/dashboard/vehicles/${id}/check`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { alert(data.error || 'Greška pri proveri.'); return; }
      await loadDashboard();
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  }

  const btnCheckAll = document.getElementById('btn-check-all');
  const checkAllStatus = document.getElementById('check-all-status');

  btnCheckAll.addEventListener('click', async () => {
    btnCheckAll.disabled = true;
    btnCheckAll.textContent = '⏳ Proveravam...';
    checkAllStatus.style.display = 'none';

    try {
      const res = await fetch('/api/dashboard/check-all', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { checkAllStatus.textContent = data.error || 'Greška.'; checkAllStatus.className = 'check-all-status status-error'; }
      else {
        checkAllStatus.textContent = data.newDebts > 0
          ? `Pronađeno ${data.newDebts} novo zaduženje(a) na ${data.vehiclesChecked} tablica.`
          : `Provereno ${data.vehiclesChecked} tablica — nema novih zaduženja.`;
        checkAllStatus.className = `check-all-status ${data.newDebts > 0 ? 'status-debt-msg' : 'status-ok-msg'}`;
      }
      checkAllStatus.style.display = 'block';
      await loadDashboard();
    } catch {
      checkAllStatus.textContent = 'Greška pri konekciji.';
      checkAllStatus.className = 'check-all-status status-error';
      checkAllStatus.style.display = 'block';
    } finally {
      btnCheckAll.disabled = false;
      btnCheckAll.textContent = '🔍 Proveri sve tablice sada';
    }
  });

  async function deleteVehicle(id) {
    if (!confirm('Obrisati ovu tablicu sa naloga? Istorija dugova će takođe biti obrisana.')) return;
    const res = await fetch(`/api/dashboard/vehicles/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) { alert(data.error || 'Greška pri brisanju.'); return; }
    loadDashboard();
  }

  // Dodavanje nove tablice
  const addPlateError = document.getElementById('add-plate-error');
  document.getElementById('btn-add-plate').addEventListener('click', async () => {
    const input = document.getElementById('new-plate-input');
    const plate = input.value.trim().toUpperCase().replace(/\s+|-/g, '');
    addPlateError.style.display = 'none';

    if (!plate) { input.focus(); return; }

    const res = await fetch('/api/dashboard/vehicles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate }),
    });
    const data = await res.json();

    if (!res.ok) {
      addPlateError.textContent = data.error || 'Greška pri dodavanju.';
      addPlateError.style.display = 'block';
      return;
    }

    input.value = '';
    await loadDashboard();

    // Inicijalna provera samo nove tablice (fire & forget)
    fetch(`/api/dashboard/vehicles/${data.vehicleId}/check`, { method: 'POST' })
      .then(() => loadDashboard())
      .catch(() => {});
  });

  document.getElementById('new-plate-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('btn-add-plate').click();
  });

  // --- Login forma ---
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const loginBtn = document.getElementById('login-btn');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.style.display = 'none';
    loginBtn.disabled = true;
    loginBtn.textContent = 'Prijavljujem...';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: document.getElementById('login-email').value.trim(),
          password: document.getElementById('login-password').value,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        loginError.textContent = data.error || 'Greška pri prijavi.';
        loginError.style.display = 'block';
        return;
      }

      btnLogout.style.display = '';
      showView('dashboard');
      loadDashboard();
    } catch {
      loginError.textContent = 'Greška pri konekciji. Pokušajte ponovo.';
      loginError.style.display = 'block';
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Prijavi se';
    }
  });

  // --- Registracija forma ---
  const form = document.getElementById('subscribe-form');
  const platesContainer = document.getElementById('plates-container');
  const addPlateBtn = document.getElementById('add-plate-btn');
  const phoneGroup = document.getElementById('phone-group');
  const formError = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');

  const notifyViber = document.getElementById('notifyViber');
  const notifyEmail = document.getElementById('notifyEmail');

  function updateVisibility() {
    phoneGroup.style.display = notifyViber.checked ? '' : 'none';
  }
  [notifyViber, notifyEmail].forEach((el) => el.addEventListener('change', updateVisibility));

  addPlateBtn.addEventListener('click', () => {
    if (platesContainer.querySelectorAll('.plate-row').length >= 10) return;
    const row = document.createElement('div');
    row.className = 'plate-row';
    row.innerHTML = `
      <input type="text" class="plate-input" placeholder="npr. NS456CD" maxlength="10" />
      <button type="button" class="remove-plate" title="Ukloni">✕</button>
    `;
    row.querySelector('.remove-plate').addEventListener('click', () => row.remove());
    platesContainer.appendChild(row);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.style.display = 'none';

    const plates = Array.from(platesContainer.querySelectorAll('.plate-input'))
      .map((el) => el.value.trim().toUpperCase().replace(/\s+|-/g, ''))
      .filter(Boolean);

    const payload = {
      plates,
      phone: document.getElementById('phone').value.trim(),
      email: document.getElementById('email').value.trim(),
      password: document.getElementById('password').value,
      notifyViber: notifyViber.checked,
      notifyEmail: notifyEmail.checked,
      consent: document.getElementById('consent').checked,
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Registrujem...';

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        formError.textContent = data.error || 'Greška na serveru. Pokušajte ponovo.';
        formError.style.display = 'block';
        return;
      }

      // Registracija uspešna — idi na dashboard
      btnLogout.style.display = '';
      showView('dashboard');
      loadDashboard();
    } catch {
      formError.textContent = 'Greška pri slanju zahteva. Proverite konekciju i pokušajte ponovo.';
      formError.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Aktiviraj besplatna obaveštenja';
    }
  });

  // --- Quick check ---
  const quickPlateInput = document.getElementById('quick-plate');
  const quickCheckBtn = document.getElementById('quick-check-btn');
  const quickResults = document.getElementById('quick-results');
  const quickResultsInner = document.getElementById('quick-results-inner');

  async function runQuickCheck() {
    const plate = quickPlateInput.value.trim().toUpperCase().replace(/\s+|-/g, '');
    if (!plate) { quickPlateInput.focus(); return; }

    quickCheckBtn.disabled = true;
    quickCheckBtn.textContent = '...';
    quickResults.style.display = 'block';
    quickResultsInner.innerHTML = `
      <div class="check-loading">
        <div class="spinner"></div>
        Proveravam sve izvore za <strong>${plate}</strong>…
      </div>`;

    try {
      const res = await fetch(`/api/check/${encodeURIComponent(plate)}`);
      const data = await res.json();

      if (!res.ok) {
        quickResultsInner.innerHTML = `<div class="error-msg">${data.error || 'Greška pri proveri.'}</div>`;
        return;
      }

      const items = data.results.map((r) => {
        if (r.error) return `<li class="check-result-item err"><span class="check-result-icon">⚠️</span><div class="check-result-body"><strong>${r.source}</strong> Nije moguće proveriti (${r.error})</div></li>`;
        if (r.debtsFound === 0) return `<li class="check-result-item ok"><span class="check-result-icon">✅</span><div class="check-result-body"><strong>${r.source}</strong> Nema evidentirano zaduženje</div></li>`;
        return `<li class="check-result-item debt"><span class="check-result-icon">❗</span><div class="check-result-body"><strong>${r.source}</strong> Evidentirano zaduženje — <a href="${r.officialUrl}" target="_blank" rel="noopener">Otvori zvanični portal →</a></div></li>`;
      });

      quickResultsInner.innerHTML = `<ul class="check-result-list">${items.join('')}</ul>`;
    } catch {
      quickResultsInner.innerHTML = `<div class="error-msg">Greška pri konekciji. Pokušajte ponovo.</div>`;
    } finally {
      quickCheckBtn.disabled = false;
      quickCheckBtn.textContent = 'Provjeri';
    }
  }

  quickCheckBtn.addEventListener('click', runQuickCheck);
  quickPlateInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runQuickCheck(); });

  // --- Init ---
  checkAuth();

})();