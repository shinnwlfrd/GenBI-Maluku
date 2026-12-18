async page => {
  const p = await page.context().newPage();
  await p.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  const fixture = await p.evaluate(async () => {
    const management = await import('/src/utils/adminManagement.ts');
    return management.normalizeCmsDocument({});
  });
  await p.setViewportSize({ width: 1440, height: 900 });
  const state = { document: fixture, version: 'test-1', conflict: false, loggedIn: false, errors: [], saves: [] };
  const user = { id: 'bootstrap', username: 'admin', name: 'Akun Uji', role: 'Super Admin', active: true, permissions: {} };
  p.on('pageerror', error => state.errors.push(error.message));
  p.on('dialog', dialog => dialog.accept());
  await p.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let status = 200;
    let json = {};
    if (path === '/api/admin/me') json = { configured: true, loggedIn: state.loggedIn, user: state.loggedIn ? user : null };
    else if (path === '/api/admin/login') { state.loggedIn = true; json = { loggedIn: true }; }
    else if (path === '/api/admin/logout') { state.loggedIn = false; json = { loggedIn: false }; }
    else if (path === '/api/admin/content') json = { source: 'neon', data: state.document, version: state.version };
    else if (path === '/api/admin/users') json = { users: [user] };
    else if (path === '/api/content' && route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      if (state.conflict || body.version !== state.version) { status = 409; json = { error: 'Konflik versi pengujian' }; }
      else {
        if (body.operation === 'activateLeadership') {
          state.document = await p.evaluate(async document => {
            const management = await import('http://localhost:3000/src/utils/adminManagement.ts');
            return management.activateLeadership(document, '2026-12-17');
          }, state.document);
        } else state.document = { ...state.document, ...body.changes };
        state.saves.push(body);
        state.version = `test-${state.saves.length + 1}`;
        json = { version: state.version };
      }
    } else if (path === '/api/content') json = { source: 'neon', data: state.document };
    else { status = 404; json = { error: 'Endpoint uji tidak dikenali' }; }
    await route.fulfill({ status, json });
  });
  await p.goto('http://localhost:4173/admin', { waitUntil: 'domcontentloaded' });
  await p.locator('#admin-username').fill('admin');
  await p.locator('#admin-password').fill('password-for-test-only');
  await p.getByRole('button', { name: 'Masuk', exact: true }).click();
  await p.getByRole('button', { name: 'Master data', exact: true }).first().waitFor();
  const results = ['login/dashboard: pass (mock API)'];
  await p.getByRole('button', { name: 'Berita dan kegiatan', exact: true }).first().click();
  const selectedPosts = fixture.posts.slice(0, 2);
  for (const post of selectedPosts) await p.getByRole('checkbox', { name: 'Pilih ' + post.title, exact: true }).check();
  await p.getByRole('combobox', { name: 'Status massal', exact: true }).selectOption('Archived');
  await p.getByRole('button', { name: 'Terapkan ke terpilih', exact: true }).click();
  await p.getByRole('button', { name: 'Simpan perubahan', exact: true }).click();
  await p.getByText('Perubahan berhasil disimpan.', { exact: true }).waitFor();
  if (!state.document.posts.filter(post => selectedPosts.some(selected => selected.id === post.id)).every(post => post.status === 'Archived')) throw new Error('Bulk status lost an update');
  results.push('bulk status: both selected articles saved');
  await p.getByRole('button', { name: 'Agenda', exact: true }).first().click();
  const originalEvent = state.document.events[0];
  await p.getByRole('button', { name: 'Edit agenda ' + originalEvent.title, exact: true }).click();
  await p.locator('#agenda-summary').fill('Nilai lama yang tidak boleh disimpan.');
  state.document.events[0] = { ...originalEvent, summary: 'Perubahan admin lain.' };
  state.version = 'test-other-admin';
  await p.getByRole('button', { name: 'Muat ulang data', exact: true }).click();
  await p.getByRole('button', { name: 'Agenda', exact: true }).first().click();
  if (await p.locator('#agenda-summary').count()) throw new Error('Stale agenda editor survived server reload');
  results.push('server reload discards old editors before updating version');
  await p.getByRole('button', { name: 'Master data', exact: true }).first().click();
  for (const kind of ['Komisariat', 'Divisi', 'Kategori berita', 'Kategori agenda', 'Tim wilayah']) {
    await p.getByRole('button', { name: kind, exact: true }).click();
    await p.getByRole('button', { name: 'Tambah ' + kind.toLowerCase(), exact: true }).click();
    await p.locator('#master-name').fill('Data Uji ' + kind);
    if (kind === 'Komisariat') {
      await p.locator('#master-campus').fill('Kampus Uji');
      await p.locator('#master-period').fill('2030-2031');
    }
    if (kind === 'Divisi') await p.locator('#master-code').fill('UJI');
    await p.getByRole('button', { name: 'Terapkan perubahan', exact: true }).click();
    await p.getByRole('button', { name: 'Edit Data Uji ' + kind, exact: true }).click();
    await p.locator('#master-name').fill('Data Uji ' + kind + ' Edit');
    await p.getByRole('button', { name: 'Terapkan perubahan', exact: true }).click();
    await p.getByRole('button', { name: 'Hapus Data Uji ' + kind + ' Edit', exact: true }).click();
    if (await p.getByText('Data Uji ' + kind + ' Edit', { exact: true }).count()) throw new Error('Delete failed: ' + kind);
    results.push(kind + ': create/edit/delete pass');
  }
  await p.getByRole('button', { name: 'Komisariat', exact: true }).click();
  await p.getByRole('button', { name: 'Hapus ' + fixture.orgUnits.find(unit => unit.scope === 'komisariat').name, exact: true }).click();
   await p.getByRole('alert').filter({ hasText: 'masih digunakan' }).waitFor();
  results.push('referenced master deletion: blocked');
  await p.getByRole('button', { name: 'Agenda', exact: true }).first().click();
  await p.getByRole('button', { name: 'Tambah agenda', exact: true }).click();
  await p.locator('#agenda-title').fill('Agenda Uji');
  await p.locator('#agenda-date').fill('2030-02-10');
  await p.locator('#agenda-end-date').fill('2030-02-09');
  await p.locator('#agenda-location').fill('Lokasi Uji');
  await p.locator('#agenda-category').selectOption({ index: 1 });
  await p.locator('#agenda-summary').fill('Ringkasan pengujian saja.');
  await p.getByRole('button', { name: 'Terapkan agenda', exact: true }).click();
   await p.getByRole('alert').filter({ hasText: 'Tanggal selesai' }).waitFor();
  await p.locator('#agenda-end-date').fill('2030-02-10');
  await p.getByRole('button', { name: 'Terapkan agenda', exact: true }).click();
  await p.getByRole('button', { name: 'Edit agenda Agenda Uji', exact: true }).click();
  await p.locator('#agenda-title').fill('Agenda Uji Edit');
  await p.getByRole('button', { name: 'Terapkan agenda', exact: true }).click();
  await p.getByRole('button', { name: 'Hapus agenda Agenda Uji Edit', exact: true }).click();
  results.push('agenda CRUD, optional division, invalid end date: pass');
  await p.getByRole('button', { name: 'Pengurus dan komisariat', exact: true }).first().click();
  await p.getByRole('button', { name: 'Periode Kepengurusan Baru', exact: true }).click();
  await p.locator('#leadership-period').fill('2030-2031');
  await p.getByRole('button', { name: 'Buat draf periode', exact: true }).click();
  await p.getByRole('button', { name: 'Tambah pengurus', exact: true }).click();
  await p.locator('#leadership-name').fill('Pengurus Uji');
  await p.locator('#leadership-role').fill('Ketua Umum');
  const draftConsent = p.getByRole('checkbox', { name: 'Pengurus sudah menyetujui publikasi foto di situs dan arsip publik.', exact: true });
  if (await draftConsent.isChecked()) throw new Error('Consent must default off');
  await draftConsent.check();
  await p.getByRole('button', { name: 'Terapkan pengurus', exact: true }).click();
  await p.getByRole('button', { name: 'Edit pengurus Pengurus Uji', exact: true }).click();
  await p.locator('#leadership-name').fill('Pengurus Uji Edit');
  await p.getByRole('button', { name: 'Terapkan pengurus', exact: true }).click();
  await p.getByRole('button', { name: 'Tambah pengurus', exact: true }).click();
  await p.locator('#leadership-name').fill('Tim Uji');
  await p.locator('#leadership-role').fill('Anggota Tim Media');
  await p.locator('#leadership-assignment').selectOption('regional-team');
  await p.locator('#leadership-team').selectOption('team-media');
  if (await p.locator('#leadership-division').count()) throw new Error('Region team must not select division');
  await p.getByRole('button', { name: 'Terapkan pengurus', exact: true }).click();
  await p.getByRole('button', { name: 'Hapus pengurus Tim Uji', exact: true }).click();
  state.conflict = true;
  await p.getByRole('button', { name: 'Simpan perubahan', exact: true }).click();
  await p.getByRole('alert').filter({ hasText: 'Data server sudah berubah' }).waitFor();
  if (state.document.leadership.draft) throw new Error('Conflict overwrote server');
  state.conflict = false;
  await p.getByRole('button', { name: 'Simpan perubahan', exact: true }).click();
  await p.getByText('Perubahan berhasil disimpan.', { exact: true }).waitFor();
  results.push('draft CRUD, core/team separation, consent off, save conflict retention: pass');
  await p.getByRole('button', { name: 'Aktifkan dan arsipkan periode lama', exact: true }).click();
  await p.getByText('Kepengurusan baru aktif. Album periode lama tersedia di Galeri publik.', { exact: true }).waitFor();
  if (state.document.members.length !== 1 || state.document.leadership.draft) throw new Error('Activation failed');
  const archivedCount = state.document.leadership.archives.reduce((count, archive) => count + archive.members.length, 0);
  if (archivedCount !== fixture.members.length) throw new Error('Archived roster lost members');
  results.push(`activation: ${archivedCount} original members archived, one new active member`);
  const publicPage = await p.context().newPage();
  await publicPage.route('**/api/content*', route => route.fulfill({ json: { source: 'neon', data: state.document } }));
  await publicPage.goto('http://localhost:4173/tentang', { waitUntil: 'domcontentloaded' });
  await publicPage.getByRole('heading', { name: 'Pengurus Uji Edit', exact: true }).waitFor();
  if (await publicPage.getByRole('img', { name: 'Foto Pengurus Uji Edit', exact: true }).count()) throw new Error('A person without an uploaded photo received a fabricated portrait');
  results.push('public new officer without uploaded photo: initials, no fabricated portrait');
  await publicPage.close();
  await p.getByRole('button', { name: 'Pengurus dan komisariat', exact: true }).first().click();
  for (const width of [375, 812, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    if (overflow) throw new Error('Overflow at ' + width);
  }
  await p.setViewportSize({ width: 375, height: 812 });
  await p.screenshot({ path: 'C:/Users/acer/AppData/Local/Temp/opencode/admin-leadership-mobile.png', fullPage: true });
  results.push('375/812/1440px layouts: no horizontal overflow');
  await p.getByRole('button', { name: 'Manajemen user', exact: true }).last().click();
  await p.getByRole('heading', { name: 'Manajemen user', exact: true }).waitFor();
  results.push('user screen integrates with shell');
  await p.setViewportSize({ width: 1440, height: 900 });
  state.document.programs = [];
  state.document.events = [];
  state.document.members = [];
  state.document.divisions = [];
  await p.getByRole('button', { name: 'Muat ulang data', exact: true }).click();
  await p.getByRole('button', { name: 'Divisi dan program', exact: true }).first().click();
  if (!await p.getByRole('button', { name: 'Simpan Program Kerja', exact: true }).isDisabled()) throw new Error('Empty divisions must disable program creation');
  results.push('empty divisions: program form disabled with recovery message');
  await p.getByRole('button', { name: 'Keluar', exact: true }).click();
  await p.getByRole('heading', { name: 'Masuk panel GenBI Maluku', exact: true }).waitFor();
  results.push('logout: returns to login');
  await p.goto('http://localhost:4173/galeri', { waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: /Arsip Kepengurusan/ }).first().waitFor();
  const albumButton = p.getByRole('button', { name: /Buka album kegiatan: Arsip Kepengurusan/ }).first();
  await albumButton.click();
  await p.getByRole('dialog').waitFor();
  await p.getByRole('button', { name: 'Tutup Lightbox', exact: true }).click();
  results.push('public gallery: archive category/album/lightbox opens and closes');
  if (state.errors.length) throw new Error(state.errors.join('\n'));
  return { results, consoleErrors: state.errors, apiMode: 'mocked, no production database touched' };
}
