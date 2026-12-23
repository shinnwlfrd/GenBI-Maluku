async page => {
  const p = await page.context().newPage();
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  const fixture = await p.evaluate(async () => (await import('/src/utils/adminManagement.ts')).normalizeCmsDocument({}));
  const state = { document: fixture, version: 'feedback-1', saves: [], errors: [] };
  const user = { id: 'bootstrap', username: 'admin', name: 'Akun Uji', role: 'Super Admin', active: true, permissions: {} };
  let releaseContent;
  let releaseSave;
  let delayContent = true;
  let delaySave = true;
  let contentStarted;
  let saveStarted;
  const contentRequest = new Promise(resolve => { contentStarted = resolve; });
  const saveRequest = new Promise(resolve => { saveStarted = resolve; });
  p.on('pageerror', error => state.errors.push(error.message));
  p.on('dialog', dialog => dialog.accept());
  await p.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/admin/me') return route.fulfill({ json: { configured: true, loggedIn: true, user } });
    if (path === '/api/admin/content') {
      if (delayContent) {
        contentStarted();
        await new Promise(resolve => { releaseContent = resolve; });
      }
      return route.fulfill({ json: { source: 'neon', data: state.document, version: state.version } });
    }
    if (path === '/api/content' && route.request().method() === 'POST') {
      if (delaySave) {
        saveStarted();
        await new Promise(resolve => { releaseSave = resolve; });
      }
      const body = route.request().postDataJSON();
      if (body.version !== state.version) return route.fulfill({ status: 409, json: { error: 'Data server sudah berubah. Muat ulang data.' } });
      state.document = { ...state.document, ...body.changes };
      state.saves.push(body);
      state.version = `feedback-${state.saves.length + 1}`;
      return route.fulfill({ json: { version: state.version } });
    }
    if (path === '/api/content') return route.fulfill({ json: { source: 'neon', data: state.document } });
    return route.fulfill({ json: { users: [user] } });
  });

  await p.goto('http://localhost:4173/admin', { waitUntil: 'domcontentloaded' });
  await contentRequest;
  await p.getByText('Memuat panel admin...', { exact: true }).waitFor();
  const loading = await p.evaluate(() => {
    const status = document.querySelector('[role="status"]');
    const spinner = status?.parentElement?.querySelector('svg');
    return {
      text: status?.textContent,
      busy: status?.closest('main')?.getAttribute('aria-busy'),
      spinClass: spinner?.getAttribute('class')?.includes('animate-spin'),
      duration: spinner ? getComputedStyle(spinner).animationDuration : '',
    };
  });
  if (loading.text !== 'Memuat panel admin...' || loading.busy !== 'true' || !loading.spinClass || loading.duration === '0s') throw new Error('Loading state not verified: ' + JSON.stringify(loading));
  delayContent = false;
  releaseContent?.();
  await p.getByRole('button', { name: 'Master data', exact: true }).first().waitFor();
  const actions = p.getByRole('group', { name: 'Tindakan dokumen' });
  if (await actions.count() !== 1) throw new Error('Save/reload actions must be grouped at the bottom of the panel');
  const shell = await actions.evaluate(el => {
    const sidebar = document.querySelector('aside');
    const account = sidebar?.querySelector('[aria-label="Akun admin"]');
    const rect = el.getBoundingClientRect();
    return {
      bottom: rect.bottom,
      height: innerHeight,
      sidebarFixed: sidebar && getComputedStyle(sidebar).position === 'fixed',
      accountBottom: account?.getBoundingClientRect().bottom,
      logoutInAccount: Boolean(account?.querySelector('button')),
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  if (Math.abs(shell.bottom - shell.height) > 2 || !shell.sidebarFixed || !shell.logoutInAccount || shell.accountBottom < shell.height - 40 || shell.overflow) {
    throw new Error('Bottom actions/fixed sidebar account not verified: ' + JSON.stringify(shell));
  }
  await p.getByRole('button', { name: 'Berita dan kegiatan', exact: true }).first().click();
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const scrolled = await actions.evaluate(el => ({
    bottom: el.getBoundingClientRect().bottom,
    accountBottom: document.querySelector('[aria-label="Akun admin"]')?.getBoundingClientRect().bottom,
    height: innerHeight,
  }));
  if (Math.abs(scrolled.bottom - scrolled.height) > 2 || scrolled.accountBottom < scrolled.height - 40) {
    throw new Error('Fixed controls moved while scrolling: ' + JSON.stringify(scrolled));
  }
  for (const viewport of [{ width: 375, height: 812 }, { width: 812, height: 375 }, { width: 1440, height: 500 }]) {
    await p.setViewportSize(viewport);
    const layout = await actions.evaluate(el => ({
      bottom: el.getBoundingClientRect().bottom,
      height: innerHeight,
      overflow: document.documentElement.scrollWidth > innerWidth,
      targets: [...el.querySelectorAll('button')].every(button => button.getBoundingClientRect().height >= 44),
    }));
    const expectedBottom = viewport.width < 1024 ? layout.height - 88 : layout.height;
    if (Math.abs(layout.bottom - expectedBottom) > 2 || layout.overflow || !layout.targets) {
      throw new Error('Fixed controls layout failed: ' + JSON.stringify({ viewport, layout }));
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(() => window.scrollTo(0, 0));

  await p.getByRole('button', { name: 'Master data', exact: true }).first().click();
  await p.getByRole('button', { name: 'Tim wilayah', exact: true }).click();
  await p.getByRole('button', { name: 'Tambah tim wilayah', exact: true }).click();
  await p.locator('#master-name').fill('Tim Animasi');
  await p.getByRole('button', { name: 'Terapkan perubahan', exact: true }).click();
  await p.getByRole('button', { name: 'Simpan perubahan', exact: true }).click();
  await saveRequest;
  await p.getByRole('button', { name: 'Memproses...', exact: true }).waitFor();
  const saving = await p.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find(el => el.textContent?.includes('Memproses...'));
    return { disabled: button?.disabled, spinner: Boolean(button?.querySelector('svg.animate-spin')) };
  });
  if (!saving.disabled || !saving.spinner) throw new Error('Saving state not verified: ' + JSON.stringify(saving));
  delaySave = false;
  releaseSave?.();
  const success = p.locator('[role="status"]').filter({ hasText: 'Perubahan berhasil disimpan.' }).first();
  await success.waitFor();
  await p.waitForTimeout(750);
  const successState = await success.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return {
      role: el.getAttribute('role'),
      surface: Boolean(el.querySelector('.bg-success-100')),
      icon: Boolean(el.querySelector('svg')),
      opacity: getComputedStyle(el).opacity,
      centerDelta: Math.abs(rect.left + rect.width / 2 - innerWidth / 2),
      rootTop: document.getElementById('genbi-toast-root')?.getBoundingClientRect().top,
    };
  });
  if (successState.role !== 'status' || !successState.surface || !successState.icon || successState.opacity !== '1' || successState.centerDelta > 2 || successState.rootTop < 16 || successState.rootTop > 24) {
    throw new Error('Success feedback not verified: ' + JSON.stringify(successState));
  }
  await success.waitFor({ state: 'detached', timeout: 3500 });

  state.version = 'stale-version';
  await p.getByRole('button', { name: 'Tambah tim wilayah', exact: true }).click();
  await p.locator('#master-name').fill('Tim Konflik');
  await p.getByRole('button', { name: 'Terapkan perubahan', exact: true }).click();
  await p.getByRole('button', { name: 'Simpan perubahan', exact: true }).click();
  const failure = p.getByRole('alert').filter({ hasText: 'Data server sudah berubah' });
  await failure.waitFor();
  const failureState = await failure.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return {
      text: el.textContent,
      surface: Boolean(el.querySelector('.bg-danger-100')),
      icon: Boolean(el.querySelector('svg')),
      centerDelta: Math.abs(rect.left + rect.width / 2 - innerWidth / 2),
      rootTop: document.getElementById('genbi-toast-root')?.getBoundingClientRect().top,
    };
  });
  if (!failureState.surface || !failureState.icon || failureState.centerDelta > 2 || failureState.rootTop < 16 || failureState.rootTop > 24) throw new Error('Failure feedback not verified: ' + JSON.stringify(failureState));

  const login = await p.context().newPage();
  await login.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/admin/me') return route.fulfill({ json: { configured: true, loggedIn: false, user: null } });
    if (path === '/api/admin/login') return route.fulfill({ status: 401, json: { error: 'Username atau kata sandi salah.' } });
    return route.fulfill({ status: 404, json: { error: 'not mocked' } });
  });
  await login.emulateMedia({ reducedMotion: 'reduce' });
  await login.goto('http://localhost:4173/admin', { waitUntil: 'domcontentloaded' });
  await login.locator('#admin-username').fill('admin');
  await login.locator('#admin-password').fill('salah-sekali');
  await login.getByRole('button', { name: 'Masuk', exact: true }).click();
  const loginAlert = login.getByRole('alert');
  await loginAlert.waitFor();
  const reduced = await loginAlert.evaluate(el => ({
    role: el.getAttribute('role'),
    surface: Boolean(el.querySelector('.bg-danger-100')),
    text: el.textContent,
    opacity: getComputedStyle(el).opacity,
    transform: getComputedStyle(el).transform,
  }));
  if (reduced.role !== 'alert' || !reduced.surface || reduced.opacity !== '1' || reduced.transform !== 'none') {
    throw new Error('Reduced-motion failure feedback not verified: ' + JSON.stringify(reduced));
  }
  await login.emulateMedia({ reducedMotion: 'no-preference' });
  await login.getByRole('button', { name: 'Masuk', exact: true }).click();
  await loginAlert.waitFor();
  const animation = await loginAlert.evaluate(el => new Promise(resolve => {
    const started = performance.now();
    const samples = [];
    const targets = [80, 350, 850, 1850, 2400, 2850];
    const surface = el.firstElementChild;
    const sample = () => {
      const elapsed = performance.now() - started;
      if (elapsed >= targets[samples.length]) {
        samples.push({
          elapsed: Math.round(elapsed),
          connected: el.isConnected,
          opacity: Number(getComputedStyle(el).opacity),
          clip: surface ? getComputedStyle(surface).clipPath : '',
        });
      }
      if (samples.length === targets.length) resolve(samples);
      else requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }));
  if (!animation[0].connected || animation[0].clip === animation[2].clip ||
      animation[1].clip === animation[2].clip || animation[2].clip !== animation[3].clip ||
      animation[3].opacity !== 1 || animation[4].clip === animation[3].clip || animation[5].connected) {
    throw new Error('Toast timing (0.2/0.5/1.5/0.5s) not verified: ' + JSON.stringify(animation));
  }
  await login.close();

  const recovery = await p.context().newPage();
  await recovery.setViewportSize({ width: 1440, height: 900 });
  let loadFailed = true;
  await recovery.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/admin/me') return route.fulfill({ json: { configured: true, loggedIn: true, user } });
    if (path === '/api/admin/content' && loadFailed) return route.fulfill({ status: 503, json: { error: 'Layanan sedang tidak tersedia.' } });
    if (path === '/api/admin/logout') return route.fulfill({ json: { loggedIn: false } });
    return route.fulfill({ json: { source: 'neon', data: fixture, version: 'recovered-1' } });
  });
  await recovery.goto('http://localhost:4173/admin');
  await recovery.getByText('Dokumen CMS belum berhasil dimuat. Gunakan Muat ulang data.', { exact: true }).waitFor();
  await recovery.getByRole('button', { name: 'Keluar', exact: true }).waitFor();
  loadFailed = false;
  await recovery.getByRole('button', { name: 'Muat ulang data', exact: true }).click();
  await recovery.getByRole('group', { name: 'Akun admin' }).waitFor();
  await recovery.getByRole('button', { name: 'Keluar', exact: true }).click();
  await recovery.getByRole('heading', { name: 'Masuk panel GenBI Maluku', exact: true }).waitFor();
  await recovery.close();

  const notFound = await p.context().newPage();
  await notFound.setViewportSize({ width: 375, height: 812 });
  await notFound.goto('http://localhost:4173/halaman-tidak-ada', { waitUntil: 'domcontentloaded' });
  await notFound.getByRole('heading', { name: 'Alamat Ini Tidak Tersedia', exact: true }).waitFor();
  const errorPage = await notFound.evaluate(() => ({
    code: [...document.querySelectorAll('span')].some(el => el.textContent === '404'),
    home: Boolean([...document.querySelectorAll('button')].find(el => el.textContent?.trim() === 'Kembali ke Beranda')),
    news: Boolean([...document.querySelectorAll('button')].find(el => el.textContent?.trim() === 'Lihat Berita & Kegiatan')),
    overflow: document.documentElement.scrollWidth > innerWidth,
  }));
  if (!errorPage.code || !errorPage.home || !errorPage.news || errorPage.overflow) throw new Error('Error page not verified: ' + JSON.stringify(errorPage));
  await notFound.getByRole('button', { name: 'Kembali ke Beranda', exact: true }).click();
  await notFound.waitForURL('http://localhost:4173/');
  await notFound.close();

  if (state.errors.length) throw new Error(state.errors.join('\n'));
  return {
    results: [
      'loading state: aria-busy, spinner animation, visible status',
      'saving state: disabled button with spinner',
      'save/reload at bottom; account and logout fixed at sidebar bottom',
      'fixed controls stay in place on scroll, mobile, landscape, and short desktop',
      'success/failure notices: semantic role, icon, tone, visible opacity',
      'toast appears, expands, holds, closes on the 0.2/0.5/1.5/0.5s timeline',
      'login failure with prefers-reduced-motion: alert visible without transform',
      'failed document load retains reload and logout; retry recovers the panel',
      'error page 404: actions work, no overflow at 375px',
    ],
    consoleErrors: state.errors,
    animationSamples: animation,
    apiMode: 'mocked, no production database touched',
  };
}
