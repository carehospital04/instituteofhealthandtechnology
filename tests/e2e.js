const { chromium } = require('playwright');
// Run: node tests/e2e.js  (needs Playwright). Screenshots go to the OS temp folder.
const base = 'file://' + require('path').resolve(__dirname, '..') + '/', out = require('os').tmpdir();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  let p = await ctx.newPage(); const sp = p; const tp = await ctx.newPage();
  const has = async (sel) => { try { await p.locator(sel).first().waitFor({ timeout: 3000 }); return true; } catch { return false; } };
  const errs = []; for (const x of [sp, tp]) { x.on('pageerror', e => errs.push(e.message)); x.on('dialog', d => d.accept()); }
  const shot = n => p.screenshot({ path: `${out}/v2-${n}.png`, fullPage: true });
  // student registers first
  await p.goto(base + 'student.html'); await p.click('#sw');
  for (const [k, v] of Object.entries({ name: 'Nimal Perera', nic: '200012345678', phone: '0771234567', address: 'Colombo', email: 's@x.lk', pass: 'secret1' })) await p.fill(`#f [name=${k}]`, v);
  await p.click('#f .btn');
  await p.click('.strip [data-act=courses]'); await p.check('#enf input[type=radio]'); await p.click('#enf .btn');
  await shot('student-home'); 
  // teacher adds content (own tab: sessionStorage is per tab)
  p = tp;
  await p.goto(base + 'teacher.html');
  await p.fill('[name=email]', 'teacher@iht.lk'); await p.fill('[name=pass]', 'teacher123'); await p.click('#f .btn');
  await p.click('[data-open=c1]'); ok(await has('td:text("Nimal Perera")'), 'teacher sees enrolled student');
  await p.click('[data-sec=payments]'); await p.selectOption('#af [name=student]', { index: 1 });
  await p.fill('#af [name=date]', '2026-12-10'); await p.fill('#af [name=description]', 'Course fee'); await p.fill('#af [name=amount]', '25000'); await p.click('#af .btn');
  await p.click('[data-act=home]'); await p.click('[data-sec=free]');
  await p.fill('#af [name=subject]', 'DNC101 Fundamentals'); await p.fill('#af [name=title]', 'Lesson 1'); await p.fill('#af [name=link]', 'https://youtu.be/dQw4w9WgXcQ'); await p.click('#af .btn');
  await shot('teacher-section');
  // student views
  p = sp; await p.goto(base + 'student.html');
  await has('.tile'); ok(await p.locator('.tile').count() === 11, 'student sees 11 tiles');
  await p.click('[data-sec=payments]'); ok(await has('td:text("Course fee")'), 'student sees own payment');
  await p.click('[data-tab="2"]'); await p.waitForTimeout(300); ok(await p.locator('td:text("Course fee")').count() === 0, 'payment tabs filter');
  await p.click('[data-act=home]'); await p.click('[data-sec=free]'); await p.click('summary:text("DNC101")');
  ok(await has('iframe.video'), 'free lesson video embeds');
  await shot('student-free');
  await p.click('[data-act=home]'); await p.click('[data-sec=inquiries]');
  await p.fill('[data-ask] [name=subject]', 'Exam date'); await p.fill('[data-ask] [name=message]', 'When is the exam?'); await p.click('[data-ask] .btn');
  await p.click('[data-act=profile]'); await shot('student-profile'); await p.click('[data-close]');
  await p.click('[data-act=edit]'); await p.fill('#ef [name=school]', 'Colombo Hospital'); await p.click('#ef .btn');
  ok(await has('.strip:has-text("Colombo Hospital")'), 'edit profile saves');
  // teacher replies
  p = tp;
  await p.goto(base + 'teacher.html#c=c1&s=inquiries'); await p.fill('[data-reply] textarea', 'Next month'); await p.click('[data-reply] .btn');
  p = sp; await p.goto(base + 'student.html#s=inquiries'); await p.reload(); ok(await has('td:text("Next month")'), 'student sees reply');
  await p.goto(base + 'student.html'); await shot('student-home2');
  ok(errs.length === 0, 'no page errors ' + errs.join('; '));
  await b.close();
})();
