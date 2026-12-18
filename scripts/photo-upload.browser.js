async page => {
  const p = await page.context().newPage();
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded' });
  const fixture = await p.evaluate(async () => {
    const management = await import('/src/utils/adminManagement.ts');
    const document = management.normalizeCmsDocument({});
    document.leadership.draft = { period: '2030-2031', members: [] };
    return document;
  });
  const state = { document: fixture, version: 'photo-1', saves: [], errors: [] };
  const user = { id: 'bootstrap', username: 'admin', name: 'Akun Uji', role: 'Super Admin', active: true, permissions: {} };
  p.on('pageerror', error => state.errors.push(error.message));
  p.on('dialog', dialog => dialog.accept());
  await p.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let status = 200;
    let json = {};
    if (path === '/api/admin/me') json = { configured: true, loggedIn: true, user };
    else if (path === '/api/admin/content') json = { source: 'neon', data: state.document, version: state.version };
    else if (path === '/api/admin/users') json = { users: [user] };
    else if (path === '/api/content' && route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      if (body.version !== state.version) { status = 409; json = { error: 'Konflik versi pengujian' }; }
      else {
        state.document = { ...state.document, ...body.changes };
        state.saves.push(body);
        state.version = `photo-${state.saves.length + 2}`;
        json = { version: state.version };
      }
    } else if (path === '/api/content') json = { source: 'neon', data: state.document };
    else { status = 404; json = { error: 'Endpoint uji tidak dikenali' }; }
    await route.fulfill({ status, json });
  });
  const results = [];
  const b64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const png = Buffer.from(b64, 'base64');
  const helper = await p.evaluate(async source => {
    const mod = await import('/src/utils/imageUpload.ts');
    const bytes = Uint8Array.from(atob(source), character => character.charCodeAt(0));
    const file = new File([bytes], 'transparent.png', { type: 'image/png' });
    const dataUrl = await mod.downscalePhoto(file);
    const image = new Image();
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = dataUrl; });
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, 1, 1);
    return {
      accepted: mod.isSupportedPhotoFile(file),
      rejectedType: !mod.isSupportedPhotoFile(new File([bytes], 'a.txt', { type: 'text/plain' })),
      prefix: dataUrl.slice(0, 23),
      alpha: context.getImageData(0, 0, 1, 1).data[3],
    };
  }, b64);
  if (!helper.accepted || !helper.rejectedType || helper.prefix !== 'data:image/webp;base64,' || helper.alpha !== 0) throw new Error('Photo helper failed: ' + JSON.stringify(helper));
  results.push('transparent PNG stays transparent as WebP; unsupported type rejected');
  await p.goto('http://localhost:4173/admin', { waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: 'Pengurus dan komisariat', exact: true }).first().click();
  const activeTarget = state.document.members.find(member => member.id === 'mem-w4');
  await p.getByText(activeTarget.name, { exact: true }).scrollIntoViewIfNeeded();
  await p.getByLabel('Unggah foto ' + activeTarget.name, { exact: true }).setInputFiles({ name: 'transparent.png', mimeType: 'image/png', buffer: png });
  await p.waitForFunction(name => [...document.images].some(image => image.alt === 'Foto ' + name && image.src.startsWith('data:image/webp;base64,')), activeTarget.name);
  await p.getByRole('button', { name: 'Simpan perubahan', exact: true }).click();
  await p.getByText('Perubahan berhasil disimpan.', { exact: true }).waitFor();
  const activeSaved = state.document.members.find(member => member.id === 'mem-w4');
  if (!activeSaved.photoUrl?.startsWith('data:image/webp;base64,') || !activeSaved.photoConsent) throw new Error('Active member photo was not saved as WebP');
  results.push('active officer photo upload: preview and save as WebP');
  await p.getByRole('button', { name: 'Periode Kepengurusan Baru', exact: true }).click();
  await p.getByRole('button', { name: 'Tambah pengurus', exact: true }).click();
  await p.locator('#leadership-name').fill('Pengurus Foto Draf');
  await p.locator('#leadership-role').fill('Ketua Umum');
  await p.locator('#leadership-unit').selectOption('unit-wilayah');
  await p.locator('#leadership-photo').setInputFiles({ name: 'transparent.png', mimeType: 'image/png', buffer: png });
  await p.getByText('Foto selesai diproses.', { exact: false }).waitFor();
  await p.getByLabel('Pengurus sudah menyetujui publikasi foto di situs dan arsip publik.', { exact: false }).check();
  await p.getByRole('button', { name: 'Terapkan pengurus', exact: true }).click();
  await p.getByRole('button', { name: 'Simpan perubahan', exact: true }).click();
  await p.getByText('Perubahan berhasil disimpan.', { exact: true }).waitFor();
  const draftMember = state.document.leadership.draft.members[0];
  if (!draftMember?.photoUrl?.startsWith('data:image/webp;base64,') || !draftMember.photoConsent) throw new Error('Draft member photo was not saved as WebP');
  results.push('leadership draft photo upload: preview and save as WebP');
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  const hero = await p.evaluate(() => [...document.querySelectorAll('article img')]
    .filter(image => image.getAttribute('src')?.includes('/officers/'))
    .map(image => ({ src: image.getAttribute('src'), loaded: image.naturalWidth > 0 })));
  if (hero.length !== 5 || !hero.every(image => image.loaded)) throw new Error('Home officer cutout design changed: ' + JSON.stringify(hero));
  results.push('homepage officer hero keeps the five cutout portraits');
  if (state.errors.length) throw new Error(state.errors.join('\n'));
  return { results, consoleErrors: state.errors, apiMode: 'mocked, no production database touched' };
}
