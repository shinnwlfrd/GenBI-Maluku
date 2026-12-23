async page => {
  const p = await page.context().newPage();
  const errors = [];
  p.on('pageerror', error => errors.push(error.message));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.route('**/api/**', route => route.fulfill({ json: {} }));
  await p.goto('http://localhost:3000/');
  const fixture = await p.evaluate(async () => (await import('/src/utils/adminManagement.ts')).normalizeCmsDocument({}));
  fixture.posts[0].title = 'JudulPanjangUntukUji'.repeat(12);
  fixture.programs[0].title = 'ProgramPanjangUntukUji'.repeat(12);
  fixture.members[0].role = 'JabatanPanjangUntukUji'.repeat(12);
  await p.unroute('**/api/**');
  const user = { id: 'bootstrap', username: 'admin', name: 'Akun Uji', role: 'Super Admin', active: true, permissions: {} };
  await p.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({ json: path === '/api/admin/me'
      ? { configured: true, loggedIn: true, user }
      : path === '/api/admin/users' ? { users: [user] }
      : { source: 'neon', data: fixture, version: 'layout-1' } });
  });
  await p.goto('http://localhost:4173/admin');
  await p.getByRole('group', { name: 'Tindakan dokumen' }).waitFor();
  const clickModule = async label => {
    if (await p.evaluate(() => innerWidth) >= 1024) {
      await p.getByRole('button', { name: label, exact: true }).first().click();
      return;
    }
    const bottomNav = p.getByRole('navigation', { name: 'Navigasi bawah panel admin' });
    const primary = bottomNav.getByRole('button', { name: label, exact: true });
    if (await primary.count()) await primary.click();
    else {
      await bottomNav.getByRole('button', { name: 'Menu navigasi', exact: true }).click();
      await p.getByRole('button', { name: label, exact: true }).last().click();
    }
  };

  const failures = [];
  let checked = 0;
  for (const viewport of [
    { width: 320, height: 568 }, { width: 375, height: 812 },
    { width: 768, height: 1024 }, { width: 812, height: 375 },
    { width: 1024, height: 600 }, { width: 1280, height: 720 },
    { width: 1440, height: 900 }, { width: 1536, height: 864 },
  ]) {
    await p.setViewportSize(viewport);
    const labels = await p.locator('aside nav').first().locator('button')
      .evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')));
    for (const label of labels) {
      await clickModule(label);
      const issues = await p.evaluate(currentLabel => {
        const issues = [];
        const headings = [...document.querySelectorAll('main h2, main h3')].map(el => el.textContent.trim());
        if (headings.filter(text => text === currentLabel).length > 1) issues.push(`duplicate title: ${currentLabel}`);
        if (currentLabel === 'Master data' && headings.includes('Data master')) issues.push('duplicate title: Data master');
        if (currentLabel === 'Manajemen user' && headings.includes('Pengguna dan akses')) issues.push('duplicate title: Pengguna dan akses');
        if (document.documentElement.scrollWidth > innerWidth) issues.push('page exceeds viewport');
        for (const el of document.querySelectorAll('main div, main form, main section, main label')) {
          if (el.clientWidth && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'visible') {
            issues.push(`${el.className}: ${el.scrollWidth}px content in ${el.clientWidth}px`);
          }
        }
        return issues.slice(-8);
      }, label);
      if (issues.length) failures.push({ viewport, label, issues });
      checked++;
    }
  }
  if (failures.length) throw new Error('Admin content overflows its container: ' + JSON.stringify(failures));

  await p.setViewportSize({ width: 1024, height: 600 });
  const sidebarNav = p.locator('aside nav');
  const thumbColor = () => sidebarNav.evaluate(el => getComputedStyle(el, '::-webkit-scrollbar-thumb').backgroundColor);
  await sidebarNav.waitForFunction(el => !el.classList.contains('admin-scrollbar-scrolling'), null, { timeout: 2000 });
  await p.evaluate(() => document.activeElement?.blur());
  if (await thumbColor() !== 'rgba(0, 0, 0, 0)') throw new Error(`Sidebar scrollbar must be hidden while idle, got ${await thumbColor()}`);
  await sidebarNav.hover();
  if (await thumbColor() !== 'rgba(0, 0, 0, 0)') throw new Error('Sidebar scrollbar must not appear on hover alone');
  const sidebar = await sidebarNav.evaluate(el => {
    const style = getComputedStyle(el);
    el.scrollTop = el.scrollHeight;
    el.dispatchEvent(new Event('scroll', { bubbles: true }));
    return { width: style.scrollbarWidth, color: style.scrollbarColor, scrollable: el.scrollTop > 0 };
  });
  await sidebarNav.waitForFunction(el => el.classList.contains('admin-scrollbar-scrolling'));
  const thumbWhileScrolling = await thumbColor();
  if (sidebar.width !== 'thin' || !sidebar.scrollable || !sidebar.color.includes('0, 0, 0, 0') || thumbWhileScrolling === 'rgba(0, 0, 0, 0)') {
    throw new Error('Sidebar must show its scrollbar only while scrolling: ' + JSON.stringify({ sidebar, thumbWhileScrolling }));
  }
  await sidebarNav.waitForFunction(el => !el.classList.contains('admin-scrollbar-scrolling'), null, { timeout: 2000 });
  if (await thumbColor() !== 'rgba(0, 0, 0, 0)') throw new Error('Sidebar scrollbar must disappear after scrolling stops');
  const accountBar = await p.locator('aside').evaluate(root => {
    const group = root.querySelector('[aria-label="Akun admin"]');
    const info = group?.querySelector('div');
    const logout = group?.querySelector('button');
    if (!group || !info || !logout) return null;
    const groupRect = group.getBoundingClientRect();
    const infoRect = info.getBoundingClientRect();
    const logoutRect = logout.getBoundingClientRect();
    const style = getComputedStyle(group);
    return {
      hasBeritaPublik: root.textContent.includes('Berita Publik'),
      borderTopWidth: style.borderTopWidth,
      backgroundColor: style.backgroundColor,
      height: groupRect.height,
      centerDelta: Math.abs((infoRect.top + infoRect.height / 2) - (logoutRect.top + logoutRect.height / 2)),
      logoutIsRight: logoutRect.left > infoRect.right,
    };
  });
  if (!accountBar || accountBar.hasBeritaPublik || accountBar.borderTopWidth !== '0px' ||
      accountBar.backgroundColor !== 'rgba(0, 0, 0, 0)' || accountBar.height > 48 ||
      accountBar.centerDelta > 2 || !accountBar.logoutIsRight) {
    throw new Error('Sidebar account bar must be compact, card-free, and right-aligned: ' + JSON.stringify(accountBar));
  }
  const auditButton = p.getByRole('button', { name: 'Audit log', exact: true }).first();
  await auditButton.focus();
  const keyboardReachable = await auditButton.evaluate(el => {
    const nav = el.closest('nav').getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return document.activeElement === el && rect.top >= nav.top && rect.bottom <= nav.bottom;
  });
  if (!keyboardReachable) throw new Error('Last sidebar module is not reachable by keyboard');
  for (const width of [320, 1024]) {
    await p.setViewportSize({ width, height: 700 });
    for (const [module, action, field] of [
      ['Master data', 'Tambah komisariat', '#master-name'],
      ['Agenda', 'Tambah agenda', '#agenda-title'],
      ['Manajemen user', 'Tambah pengguna', '#create-user-name'],
    ]) {
      await clickModule(module);
      await p.getByRole('button', { name: action, exact: true }).click();
      await p.locator(field).fill('NamaPanjangUntukUji'.repeat(6));
      const overflow = await p.evaluate(() => [...document.querySelectorAll('main form, main fieldset, main input, main select, main textarea')]
        .filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && (rect.right > innerWidth || el.clientWidth && el.scrollWidth > el.clientWidth + 2 && !['INPUT', 'TEXTAREA'].includes(el.tagName));
        }).map(el => el.id || el.tagName));
      if (overflow.length) throw new Error(`Editor ${module} at ${width}px overflows: ${overflow.join(', ')}`);
      await p.getByRole('button', { name: 'Batal', exact: true }).click();
    }
  }
  await p.setViewportSize({ width: 375, height: 812 });
  const bottomBar = await p.getByRole('navigation', { name: 'Navigasi bawah panel admin' }).evaluate(el => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    overflowX: getComputedStyle(el).overflowX,
  }));
  if (bottomBar.scrollWidth > bottomBar.clientWidth || bottomBar.overflowX === 'auto' || bottomBar.overflowX === 'scroll') {
    throw new Error('Mobile bottom bar must fit without its own scrollbar: ' + JSON.stringify(bottomBar));
  }
  await clickModule('Pelanggan buletin');
  const tableScroll = await p.locator('table').evaluate(table => {
    const container = table.parentElement;
    container.scrollLeft = container.scrollWidth;
    return container.clientWidth >= container.scrollWidth || container.scrollLeft > 0;
  });
  if (!tableScroll) throw new Error('Wide table cannot be scrolled on mobile');
  if (errors.length) throw new Error(errors.join('\n'));
  return { checked, editorsChecked: 6, sidebar, keyboardReachable, tableScroll, consoleErrors: errors, apiMode: 'mocked' };
}
