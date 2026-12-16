// IHT LMS — all data lives in this browser's localStorage.
// shortcut: no server, so data is per-browser and passwords are not secret; move to a real backend (Firebase/Supabase) before real students use it.
const KEY = 'iht-lms';
const SEED = {
  teachers: [{ id: 't1', name: 'IHT Admin', email: 'teacher@iht.lk', pass: 'teacher123' }],
  students: [],
  courses: [{
    id: 'c1', teacherId: 't1', students: [],
    title: 'Introduction to Nursing Care',
    desc: 'Foundations of patient care, hygiene and safety for health care assistants.',
    lessons: [{ title: 'Welcome to the course', video: '', notes: 'Read through the course outline and introduce yourself to your teacher.' }],
  }],
};
const load = () => JSON.parse(localStorage.getItem(KEY)) || structuredClone(SEED);
const save = d => localStorage.setItem(KEY, JSON.stringify(d));
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ytId = url => (String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || [])[1];
const session = () => JSON.parse(sessionStorage.getItem('iht-user') || 'null');
const setSession = u => (u ? sessionStorage.setItem('iht-user', JSON.stringify(u)) : sessionStorage.removeItem('iht-user'));

const app = document.getElementById('app');
const nav = document.getElementById('nav');
const page = document.body.dataset.page;
const formData = f => Object.fromEntries(new FormData(f));

function setNav(user) {
  nav.innerHTML = user
    ? `<span style="align-self:center;font-weight:600">${esc(user.name)}</span><button id="logout">Log out</button>`
    : `<a href="student.html">Student Login</a><a href="teacher.html">Teacher Login</a>`;
  document.getElementById('logout')?.addEventListener('click', () => { setSession(null); location.reload(); });
}

function courseCards(courses, action) {
  return courses.length
    ? `<div class="grid">${courses.map(c => `<div class="card"><h3>${esc(c.title)}</h3><p class="muted">${esc(c.desc)}</p><p class="muted">${c.lessons.length} lesson(s)</p>${action ? action(c) : ''}</div>`).join('')}</div>`
    : '<p class="muted">No courses yet.</p>';
}

function lessonView(l) {
  const id = ytId(l.video);
  return `<div class="card"><h3>${esc(l.title)}</h3>
    ${id ? `<iframe class="video" src="https://www.youtube.com/embed/${id}" allowfullscreen title="${esc(l.title)}"></iframe>`
         : l.video ? `<p><a class="btn blue sm" href="${esc(l.video)}" target="_blank" rel="noopener">Open lesson material</a></p>` : ''}
    <p class="notes">${esc(l.notes)}</p></div>`;
}

// ---------- Home ----------
function home() {
  setNav(session());
  app.innerHTML = `<section class="hero"><h1>Learning Management System</h1>
    <p>Where Health Care Professionals Equip</p>
    <div class="row"><a class="btn" href="student.html">Student Login</a><a class="btn ghost" href="teacher.html">Teacher Login</a></div></section>
    <h2>Our Courses</h2>${courseCards(load().courses)}`;
}

// ---------- Auth (shared by student & teacher, separate accounts) ----------
function authForm(role, register) {
  const label = role === 'teacher' ? 'Teacher' : 'Student';
  app.innerHTML = `<div class="card auth"><h2>${label} ${register ? 'Register' : 'Login'} <span class="badge">${label}</span></h2>
    <form id="f">${register ? '<label>Full name<input name="name" required></label>' : ''}
      <label>Email<input name="email" type="email" required autocomplete="username"></label>
      <label>Password<input name="pass" type="password" required minlength="6" autocomplete="${register ? 'new' : 'current'}-password"></label>
      <p class="err" id="err" role="alert"></p>
      <button class="btn">${register ? 'Create account' : 'Log in'}</button></form>
    ${role === 'student' ? `<p class="muted">${register ? 'Have an account? <a href="#" id="sw">Log in</a>' : 'New student? <a href="#" id="sw">Register</a>'}</p>`
                         : '<p class="muted">Teacher accounts are created by an existing teacher. <a href="student.html">Student login →</a></p>'}</div>`;
  document.getElementById('sw')?.addEventListener('click', e => { e.preventDefault(); authForm(role, !register); });
  document.getElementById('f').addEventListener('submit', e => {
    e.preventDefault();
    const v = formData(e.target), d = load(), list = d[role + 's'], email = v.email.trim().toLowerCase();
    const err = m => (document.getElementById('err').textContent = m);
    if (register) {
      if (list.some(u => u.email === email)) return err('An account with this email already exists.');
      const u = { id: uid(), name: v.name.trim(), email, pass: v.pass };
      list.push(u); save(d); setSession({ role, id: u.id, name: u.name });
    } else {
      const u = list.find(u => u.email === email && u.pass === v.pass);
      if (!u) return err('Wrong email or password.');
      setSession({ role, id: u.id, name: u.name });
    }
    render();
  });
}

// ---------- Student ----------
function student(user) {
  const d = load();
  const mine = d.courses.filter(c => c.students.includes(user.id));
  const others = d.courses.filter(c => !c.students.includes(user.id));
  app.innerHTML = `<h2>My Courses</h2>${courseCards(mine, c => `<button class="btn blue sm" data-open="${c.id}">Open course</button>`)}
    <h2 style="margin-top:2rem">Available Courses</h2>${courseCards(others, c => `<button class="btn sm" data-enroll="${c.id}">Enroll</button>`)}`;
  app.onclick = e => {
    const { enroll, open } = e.target.dataset;
    if (enroll) { d.courses.find(c => c.id === enroll).students.push(user.id); save(d); student(user); }
    if (open) {
      const c = d.courses.find(c => c.id === open);
      app.onclick = null;
      app.innerHTML = `<p><a href="student.html">← Back to my courses</a></p><h2>${esc(c.title)}</h2><p class="muted">${esc(c.desc)}</p>
        ${c.lessons.map(lessonView).join('') || '<p class="muted">No lessons yet.</p>'}`;
    }
  };
}

// ---------- Teacher ----------
function teacher(user, openId) {
  const d = load();
  const mine = d.courses.filter(c => c.teacherId === user.id);
  const c = mine.find(c => c.id === openId);
  if (c) {
    const names = c.students.map(id => d.students.find(s => s.id === id)).filter(Boolean);
    app.innerHTML = `<p><a href="#" data-back>← Back to dashboard</a></p><h2>${esc(c.title)}</h2>
      <div class="card"><h3>Lessons</h3><ul class="list">${c.lessons.map((l, i) => `<li><span>${i + 1}. ${esc(l.title)}</span><button class="btn ghost sm" data-del="${i}">Delete</button></li>`).join('') || '<li class="muted">No lessons yet.</li>'}</ul></div>
      <div class="card"><h3>Add lesson</h3><form id="lf">
        <label>Lesson title<input name="title" required></label>
        <label>Video / material link (YouTube, Google Drive, PDF…)<input name="video" type="url" placeholder="https://"></label>
        <label>Notes<textarea name="notes" rows="5"></textarea></label>
        <button class="btn">Add lesson</button></form></div>
      <div class="card"><h3>Enrolled students (${names.length})</h3><ul class="list">${names.map(s => `<li><span>${esc(s.name)}</span><span class="muted">${esc(s.email)}</span></li>`).join('') || '<li class="muted">No students yet.</li>'}</ul></div>
      <button class="btn ghost sm" data-delcourse>Delete course</button>`;
    document.getElementById('lf').addEventListener('submit', e => { e.preventDefault(); c.lessons.push(formData(e.target)); save(d); teacher(user, c.id); });
    app.onclick = e => {
      const t = e.target.dataset;
      if ('back' in t) { e.preventDefault(); teacher(user); }
      if (t.del) { c.lessons.splice(+t.del, 1); save(d); teacher(user, c.id); }
      if ('delcourse' in t && confirm(`Delete "${c.title}" and all its lessons?`)) { d.courses = d.courses.filter(x => x !== c); save(d); teacher(user); }
    };
    return;
  }
  app.innerHTML = `<h2>Teacher Dashboard</h2>${courseCards(mine, c => `<button class="btn blue sm" data-open="${c.id}">Manage</button> <span class="muted">${c.students.length} student(s)</span>`)}
    <div class="card" style="margin-top:1.5rem"><h3>Create course</h3><form id="cf">
      <label>Course title<input name="title" required></label>
      <label>Description<textarea name="desc" rows="3"></textarea></label>
      <button class="btn">Create course</button></form></div>
    <div class="card"><h3>Add a teacher</h3><form id="tf">
      <label>Full name<input name="name" required></label>
      <label>Email<input name="email" type="email" required></label>
      <label>Password<input name="pass" type="password" required minlength="6" autocomplete="new-password"></label>
      <p class="err" id="terr" role="alert"></p>
      <button class="btn blue">Add teacher</button></form></div>`;
  app.onclick = e => { if (e.target.dataset.open) teacher(user, e.target.dataset.open); };
  document.getElementById('cf').addEventListener('submit', e => {
    e.preventDefault();
    const c = { id: uid(), teacherId: user.id, students: [], lessons: [], ...formData(e.target) };
    d.courses.push(c); save(d); teacher(user, c.id);
  });
  document.getElementById('tf').addEventListener('submit', e => {
    e.preventDefault();
    const v = formData(e.target), email = v.email.trim().toLowerCase();
    if (d.teachers.some(t => t.email === email)) return (document.getElementById('terr').textContent = 'That email is already a teacher.');
    d.teachers.push({ id: uid(), name: v.name.trim(), email, pass: v.pass }); save(d);
    e.target.reset(); document.getElementById('terr').textContent = `Teacher added. They can log in at teacher.html.`;
  });
}

function render() {
  const user = session();
  if (page === 'index') return home();
  const ok = user?.role === page;
  setNav(ok ? user : null);
  app.onclick = null;
  if (!ok) return authForm(page, false);
  page === 'teacher' ? teacher(user) : student(user);
}
render();
