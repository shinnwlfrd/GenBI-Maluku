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

  const failures = [];
  let checked = 0;
  for (const viewport of [
    { width: 320, height: 568 }, { width: 375, height: 812 },
    { width: 768, height: 1024 }, { width: 812, height: 375 },
    { width: 1024, height: 600 }, { width: 1280, height: 720 },
    { width: 1440, height: 900 }, { width: 1536, height: 864 },
  ]) {
    await p.setViewportSize(viewport);
    const labels = await p.locator('nav[aria-label="Modul panel pengurus"]:visible button')
      .evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')));
    for (const label of labels) {
      await p.getByRole('button', { name: label, exact: true }).first().click();
      const issues = await p.evaluate(() => {
        const issues = [];
        if (document.documentElement.scrollWidth > innerWidth) issues.push('page exceeds viewport');
        for (const el of document.querySelectorAll('main div, main form, main section, main label')) {
          if (el.clientWidth && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'visible') {
            issues.push(`${el.className}: ${el.scrollWidth}px content in ${el.clientWidth}px`);
          }
        }
        return issues.slice(-8);
      });
      if (issues.length) failures.push({ viewport, label, issues });
      checked++;
    }
  }
  if (failures.length) throw new Error('Admin content overflows its container: ' + JSON.stringify(failures));

  await p.setViewportSize({ width: 1024, height: 600 });
  const sidebar = await p.locator('aside nav').evaluate(el => {
    const style = getComputedStyle(el);
    el.scrollTop = el.scrollHeight;
    return { width: style.scrollbarWidth, color: style.scrollbarColor, scrollable: el.scrollTop > 0 };
  });
  if (sidebar.width !== 'thin' || !sidebar.scrollable || !sidebar.color.includes('0, 0, 0, 0')) {
    throw new Error('Sidebar must retain scrolling with a thin scrollbar and transparent track: ' + JSON.stringify(sidebar));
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
      await p.getByRole('button', { name: module, exact: true }).first().click();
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
  await p.getByRole('button', { name: 'Pelanggan buletin', exact: true }).last().click();
  const tableScroll = await p.locator('table').evaluate(table => {
    const container = table.parentElement;
    container.scrollLeft = container.scrollWidth;
    return container.clientWidth >= container.scrollWidth || container.scrollLeft > 0;
  });
  if (!tableScroll) throw new Error('Wide table cannot be scrolled on mobile');
  if (errors.length) throw new Error(errors.join('\n'));
  return { checked, editorsChecked: 6, sidebar, keyboardReachable, tableScroll, consoleErrors: errors, apiMode: 'mocked' };
}
