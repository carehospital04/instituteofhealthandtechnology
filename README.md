# Institute of Health & Technology — LMS

Static LMS (no build step). Colours: white, blue, red from the IHT logo.

- `index.html` — home page with the course list
- `student.html` — student register / login, enrol, view lessons (YouTube links play inline)
- `teacher.html` — separate teacher login: create courses, add lessons, see enrolled students, add teachers

Default teacher login: `teacher@iht.lk` / `teacher123` (change it after first login by adding your own teacher).

Run: open `index.html`, or deploy the folder to any static host (Vercel, Netlify, GitHub Pages).

> Note: data is saved in the browser's localStorage, so each browser has its own copy. Before real students use it, connect a backend (Firebase or Supabase) so data is shared and passwords are secure.
