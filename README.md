# Institute of Health & Technology — LMS

Static LMS (no build step), laid out like the IMBS student LMS, in IHT white / blue / red.

- `index.html` — home page with the course list
- `student.html` — Student LMS: register, Add Course, My Courses / My Profile / Edit Profile, and the dashboard tiles:
  Notice Board, Time Table, Live Lectures, Free Lessons, Practicals, Assignments, Online Exam, Attendance, Payments, Results, Inquiries
- `teacher.html` — separate teacher login: create courses, fill every tile for a course (payments, attendance and results can target one student), reply to inquiries, see enrolled students, add teachers

Default teacher login: `teacher@iht.lk` / `teacher123` (change it after first login by adding your own teacher).

Run: open `index.html`, or deploy the folder to any static host (Vercel, Netlify, GitHub Pages).

> Note: data is saved in the browser's localStorage, so each browser has its own copy. Before real students use it, connect a backend (Firebase or Supabase) so data is shared and passwords are secure.

Test: `node tests/e2e.js` (Playwright).
