# Cloud & DevOps Engineer — Zero to Job Ready

A free, self-paced **120-day** learning website for becoming job-ready for entry-level Cloud and DevOps roles (Cloud Support Associate, Junior Cloud/DevOps Engineer, Cloud Operations, Infrastructure Support, Junior SRE).

It is a plain **HTML + CSS + JavaScript** website. There is **no build step, no server, no database, no login, no paid API**. You can open it by double-clicking `index.html`, keep it on a USB drive, edit it in VS Code, and host it free on Cloudflare Pages or GitHub Pages.

> This is a self-study programme. It does not issue certificates and is not accredited. Completing it does not guarantee a job — your projects and how you explain them are what count.

---

## What's inside

| Section | What it does |
|---|---|
| Dashboard | Current lesson, IST session "right now", days completed, topics mastered, average quiz, streak, revision due, weak topics |
| Laptop setup | Step-by-step Windows 11 + WSL2 + tools checklist (Day 1 unlocks after you verify it) |
| 120-day roadmap | 5 phases, 18 topics, day tiles coloured by status, mastery-gate status per topic |
| Daily lessons | Every day follows the 15-step slow-learner method: what → why → where used → analogy → how it works → diagram → demo → every command word by word → practise together → practise alone → quiz → mistakes → another example → summary → explain in your own words |
| Daily checklist & timetable | Morning 6:30–8:30 and evening 7:30–9:30 IST sessions with tick boxes |
| Concepts & glossary | 447 technical words explained simply, linked to their lesson |
| Practical labs | Every day's hands-on tasks in one list |
| Practice terminal | A **clearly labelled simulation** for typing basic Linux commands (it does not run real commands) |
| Command reference | 295 commands from the lessons, each explained word by word, with ⚠ warnings for dangerous ones |
| Quizzes | 480 questions with hints and explanations; mixed practice mode |
| Mastery gates | One per topic: 5 questions + practical checklist + troubleshooting scenario + 3 interview questions + explain-it-yourself, scored with your rules (below 60 re-teach, 60–74 practice, 75–89 one more challenge, 90+ mastered; needs 4/5 correct in part A) |
| Troubleshooting | 15 realistic incidents solved with the 8-step method; answers stay hidden until you investigate |
| Interview bank | 240 questions with model answers, filters by topic and level, 10-question mock interview |
| Projects | 6 portfolio projects with business problem, diagram, tools, installation, steps, commands, expected output, troubleshooting, security, cost, README, resume lines and interview explanation |
| Notes, flashcards, revision centre, weak topics | Your own notes; spaced-repetition flashcards; lessons return after 1, 3, 7, 21 and 60 days; automatic weak-topic tracking |
| Progress & backup | Copyable progress summary for a new chat, JSON export/import, reset, printable self-study completion report |
| **Learning pace** | *Deep* (default): every lesson gets a learn day and a reinforcement day after sleep (~240 study days). *Standard*: one lesson a day. Change it in Progress & backup |
| **Reinforcement sessions** | Recall from memory → word recall → quiz in a new order → teach it aloud → redo the practical faster |
| **Memory review** | Spaced-repetition review of quiz questions from your lessons (back after 1, 2, 4, 8, 16, 32, 64 days) |
| **Memory card** | A one-screen summary at the top of every lesson — read it first, last and before sleep |
| **🔊 Listen** | Text-to-speech on lesson sections, memory cards, English phrases and the pronunciation guide (speed adjustable) |
| **English & communication** | 48 lessons: technical grammar, stand-ups, tickets, emails, incident updates, interviews (STAR, HR round, salary/notice period), LinkedIn, and professional ethics — plus a daily "Speak it" task in every lesson |
| **How to learn & remember** | 10 study methods for a weak memory and 14 memory tricks for course topics |
| **Mentor check** | "Copy for mentor" buttons format your explanations, gate answers and English practice for honest grading and correction by your AI mentor |
| **Install as app** | Installable on Android/Windows/iPhone (PWA), with steps to make a real APK for free |
| Search | Press `/` anywhere |
| Offline | Works offline after the first visit when hosted (service worker), and always works from your own disk |

All progress is saved in your browser's **LocalStorage**. It stays after refresh, but it lives in *that* browser on *that* device only. **Export a backup every week** (Progress & backup → Export).

---

## Project structure

```
cloud-devops-zero-to-job-ready/
├── index.html                 # page shell and navigation
├── css/styles.css             # all styling (light + dark theme, mobile layout)
├── js/app.js                  # the app: router, pages, quizzes, gates, storage, terminal simulation
├── js/data/course.js          # phases, 18 topics with mastery-gate content, timetable, resources
├── js/data/days-phase1.js     # Days 1–30  (computers, Linux, networking, Git, Bash, Python)
├── js/data/days-phase2.js     # Days 31–55 (cloud and AWS)
├── js/data/days-phase3.js     # Days 56–80 (DevOps, Docker, CI/CD, Terraform, Ansible)
├── js/data/days-phase4.js     # Days 81–102 (Kubernetes, monitoring, DevSecOps, troubleshooting)
├── js/data/days-phase5.js     # Days 103–120 (capstone, portfolio, interviews, job readiness)
├── js/data/projects.js        # six portfolio projects
├── js/data/troubleshooting.js # troubleshooting challenges
├── js/data/setup.js           # laptop setup checklist, AWS cost notes, free labs
├── js/data/english.js         # 48 English & communication lessons, pronunciation, memory methods
├── sw.js                      # offline cache (used when hosted on http/https)
├── manifest.json              # lets you "install" the site on a phone or desktop
└── assets/                   # icon.svg + PNG app icons (192, 512, maskable)
```

---

## 1. Run it on your laptop

**Easiest:** double-click `index.html`. It opens in your browser and works fully offline.

**As a local web server** (enables the offline service worker, same as hosting):

```bash
cd cloud-devops-zero-to-job-ready
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Press `Ctrl + C` to stop.

> Progress saved at `file://…/index.html` and at `http://localhost:8000` is stored separately by the browser. Pick one way and stick to it, or move progress with Export/Import.

---

## 2. Edit the course

Open the folder in VS Code. Lesson content lives in `js/data/days-phaseN.js`. Each day looks like this:

```js
D({ d: 13, t: "File permissions",
  what: "...", why: "...", where: "...", analogy: "...", how: "...",
  dia: "ASCII diagram",
  demo: [["chmod 640 secret.txt", "640 = user rw (6), group r (4), others none (0)", "expected output"]],
  task: "Practise together...", alone: "Practise alone...",
  quiz: [["Question?", ["option A", "option B", "option C", "option D"], 0, "Explanation", "optional hint"]],
  sc: ["Real-world scenario question", "Answer"],
  mc: "Common misunderstanding (optional)",
  iv: [["B", "Interview question", "Model answer"]],   // B beginner, I intermediate, P practical, S scenario
  g: ["Term|Simple definition"],
  sum: ["Summary point"] });
```

- In text, `` `code` `` becomes code formatting and `**bold**` becomes bold.
- In `demo`, explain each word as `word = meaning | word = meaning`.
- The quiz answer number starts at **0** (0 = first option).
- Save the file and refresh the browser. If a page breaks, open the browser console (F12) to see the error — usually a missing comma or quote.

---

## 3. Upload to GitHub

1. Create a free account at <https://github.com> and turn on two-factor authentication.
2. Click **New repository** → name it `cloud-devops-zero-to-job-ready` → Public → **do not** add a README (you already have one) → Create.
3. In Ubuntu (WSL2), go to the folder and push it:

```bash
cd ~/cloud-devops-zero-to-job-ready
git init
git add .
git commit -m "Add Cloud & DevOps learning website"
git branch -M main
git remote add origin git@github.com:YOUR-USERNAME/cloud-devops-zero-to-job-ready.git
git push -u origin main
```

(If you haven't added an SSH key to GitHub yet, follow Laptop setup → "SSH key added to GitHub", or use GitHub Desktop.)

Every time you edit: `git add . && git commit -m "Describe the change" && git push`.

---

## 4. Deploy free on Cloudflare Pages

**Option A — connect your GitHub repository (auto-deploys on every push)**

1. Sign up free at <https://dash.cloudflare.com>.
2. Go to **Workers & Pages** → **Create** → choose **Pages** → **Connect to Git**. (If the screen shows Workers first, look for the link to create a Pages project.)
3. Authorise GitHub and select `cloud-devops-zero-to-job-ready` → **Begin setup**.
4. Build settings:
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** `exit 0` (or leave blank — there is nothing to build)
   - **Build output directory:** leave empty / `/` — the site is in the repository root
5. **Save and Deploy**. After about a minute you get a free address like `https://cloud-devops-zero-to-job-ready.pages.dev`.

**Option B — direct upload (no Git needed)**

Workers & Pages → Create → Pages → **Upload assets** → give the project a name → drag in the unzipped folder (the one containing `index.html`) → Deploy.

Cloudflare's dashboard changes from time to time; if a button has moved, follow the official guide: <https://developers.cloudflare.com/pages/framework-guides/deploy-anything/>.

## 5. Or deploy free on GitHub Pages

Repository → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save. Your site appears at `https://YOUR-USERNAME.github.io/cloud-devops-zero-to-job-ready/` after a minute or two.

---

## 6. Install it as an app / make an APK

1. Deploy it (step 4 or 5) so it has an `https://` address.
2. **Android:** open the address in Chrome → ⋮ menu → **Install app**. It gets its own icon and works offline.
3. **Real APK file (free):** go to <https://www.pwabuilder.com>, paste your site address → Start → **Package for stores → Android → Generate package**. Download the zip; it contains the APK/AAB and a **signing key** — keep the key safe (you need it to publish updates). Copy the APK to your phone and install it.
4. **iPhone:** Safari → Share → **Add to Home Screen**.

The app updates itself from your website the next time it's online.

## Backups and moving devices

- **Export:** Progress & backup → Export progress (JSON). Keep the file in Google Drive or email it to yourself.
- **Import:** Progress & backup → Import progress → choose the file.
- Each browser/device keeps its own progress. Export on one, import on the other.
- Clearing browser data deletes progress unless you exported it.

## Continuing with your AI mentor

At the end of each day, open **Progress & backup → Copy summary** and paste it into a new chat. Your mentor can then continue from your exact position. (The website cannot see your chats, and the chat cannot see your website — the summary connects them.)

## Honesty rules built into the site

- AWS labs are labelled **Simulation** unless you choose to use your own account. AWS sign-up requires a payment card even on the Free plan; the course never requires it.
- The practice terminal is a simulation and says so.
- The completion report is a self-study record, not a certificate.

## Licence

Your copy is yours to edit, back up and host. Linked third-party documentation belongs to its owners.
