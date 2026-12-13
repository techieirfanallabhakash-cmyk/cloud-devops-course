# Stage 1 upgrade report: Cloud & DevOps + AI · 180 Days (v4.0)

## 1. What Stage 1 covered
| Area | Status |
|---|---|
| Backup of v3 source | Done (`course-backup-v3.zip`) |
| Accuracy and security audit (whole course) | Done, with fixes listed below |
| Phase 1 (Days 1–14) rebuilt in the 14-part lesson format | Done (12 lesson days) |
| "Hindi mein samjho" deep Hinglish explanations | Phase 1 done, with an on/off switch in More |
| Troubleshooting lab | 21 incidents, investigate-first flow |
| Weak-topic tracking, revision advice, weekly report | Done (Progress page) |
| Honest mastery (opening a lesson ≠ mastery) | Done |
| Projects system (8 projects) | Stage 2 |
| Phases 2–8 in 14-part format + Hinglish | Stage 3 |
| Phase exams, practical exams, final grade out of 100 | Stage 4 |

## 2. Technical audit: problems found and fixed
| # | Where | Problem | Fix |
|---|---|---|---|
| 1 | Day 41 cron project | Crontab line used `/home/$USER/...`; cron does not reliably set `$USER` | Full path `/home/irfan/...` and explanation to replace with your username |
| 2 | Ansible playbook (Day 149) | Used the `dnf` module (Red Hat family only) without explaining it | `ansible.builtin.package` (works on Ubuntu and Amazon Linux) plus a note on `apt` vs `dnf` modules |
| 3 | Terraform EC2 (Day 145) | Example referenced a data source and a security group that were not shown, so it could not run | Complete working code: AMI data source, security group (SSH only from `var.my_ip`), instance, output, and how to pass `my_ip` and destroy |
| 4 | Python disk alert (Day 75) | Opened the log file without closing it | `with open(...)` block |
| 5 | Docker install (Day 114) | `curl ... \| sudo sh` with no review step | Download, read with `less`, then run, explaining why |
| 6 | Users lesson (Day 22) | `adduser` is Ubuntu/Debian-specific | Note with the Amazon Linux/Red Hat `useradd` + `passwd` equivalent |
| 7 | Maven lesson (Day 141) | Suggested a Maven stage in the plain Jenkins container, which has no Maven | Use GitHub Actions + setup-java, or add the Maven tool in Jenkins first |
| 8 | S3 website (Day 96) | Public bucket risk not stated | Security warning: public content only, never backups or private data |
| 9 | All AWS days (85–112) | No consistent cost or cleanup warning | Cost and cleanup card on every AWS lesson ("Free Tier does not mean everything is free") |
| 10 | Quizzes | Joke answer options ("Only on Fridays") | Replaced with realistic wrong answers |
| 11 | Mastery score | Counted days marked done even with no quiz answered | A day counts only when it is done AND its quiz is answered |

Checked and found correct (no change needed):
- the Windows commands (`Win32_Processor`, `curl.exe`, `cmd /c ver`)
- Ubuntu `apt` vs Amazon Linux `dnf` usage in EC2 lessons
- security groups (SSH only from your IP)
- Compose database not exposed to the host
- the Kubernetes Secrets warning (base64 is not encryption)
- GitHub Actions secret usage
- the `.gitignore` for `.env` and Terraform state
- the interview answers

No lesson teaches `chmod 777`, hard-coded credentials, a public database or open SSH. These appear only as wrong quiz answers, with explanations.

Known items still to verify in later stages:
- the `kind` download URL pins v0.24.0; the lesson tells you to check the latest version
- the Ollama embed API example in AI week 16

## 3. Testing report (actually run)
The tests ran in headless Chromium at a 390×844 phone size.
| Test | Result |
|---|---|
| v3 saved progress (days, notes, answers, flashcards, drill) still loads after upgrade | PASS |
| Home shows the correct current day from old progress | PASS |
| Phase 1 lesson shows all 14 parts | PASS |
| Hindi box shows, and the switch turns it off and on | PASS |
| Saved quiz answers stay after reload | PASS |
| Wrong answer + "difficult" mark appear in weak topics | PASS |
| Weekly report renders | PASS |
| AWS lessons show the cost and cleanup card | PASS |
| Troubleshooting hides the answer until you investigate and choose | PASS |
| Backup import restores progress after clearing the browser | PASS |
| All 180 days, 26 AI lessons, 21 incidents and every main page open | PASS |
| Internal links all point to valid pages | PASS |
| JavaScript errors during all of the above | None |
| Offline single-file version opens and works | PASS |

Not verified:
- a real Android phone
- install as an app from GitHub Pages
- service-worker offline mode on GitHub Pages
- running every course command on a real Ubuntu, Windows or AWS system. Commands were reviewed by reading them, not executed.

## 4. How to update safely
1. In the app, go to **More → Export backup** first.
2. Extract the ZIP and upload all files and folders to your `cloud-devops-course` GitHub repo (they replace the old ones).
3. Open the site and pull down to refresh. The new `sw.js` version (`devops180-v4.0`) makes phones download the new files.
4. Your progress uses the same storage key, so it stays. If anything looks wrong, use **More → Import backup**.

## 5. How to run offline
- **Single file:** open `DevOps-180-Course-offline.html` in Chrome or Edge, with no internet needed.
- **Installed app:** open your GitHub Pages link in Chrome on Android → ⋮ → Add to Home screen. It works offline after the first visit.
- Progress is saved per browser and device. Use Export/Import backup to move it.

## 6. Remaining limitations
- Phases 2–8 still use the shorter lesson format (Stage 3).
- No full project system yet (Stage 2).
- No phase exams or final grade out of 100 yet (Stage 4).
- Content was written and reviewed by an AI, not by a human expert. Check official documentation for anything important.
- No course can guarantee a job. This course builds skills you can demonstrate.

---

# Stage 2 report: 8 real projects (v5.0)

## What was added
- **Projects dashboard** (Course tab, Home): 8 projects that build on each other, with one app (status-app) growing from EC2 to Docker, CI/CD, Terraform + Ansible, and Kubernetes + monitoring.
- Every project has 14 parts: objective, real-world problem, architecture diagram, tools and prerequisites, step-by-step implementation, complete source code with each file explained, expected output, testing, troubleshooting, security checklist, cost, cleanup, a README template, an interview explanation and an evaluation rubric (100 points).
- **Completion gate:** a project can only be marked complete when every practical step is ticked AND a valid GitHub repository link is added. You score yourself with the rubric (0–100).
- Projects count toward XP, badges ("Builder", "Portfolio pro") and the job-ready score (20%).

## Project code verification (actually run)
| Check | Result |
|---|---|
| Project 1 `sysmon.sh`, `backup.sh`: `bash -n` + real runs (warning exit code, error exit code 2, keeps only N backups) | PASS |
| Project 2 `monitor.py`: 5 pytest tests + real run with a bad site (exit 1) | PASS |
| status-app `app.py`: 3 pytest tests (health, up/down, metrics) | PASS. The `prometheus_client` package could not be installed in this environment, so the metrics library was replaced by a small test stub for this run. On your machine, install the real package from requirements.txt |
| `deploy.sh`, `cleanup.sh`, `setup-ec2.sh`, `make-inventory.sh`: `bash -n` syntax check | PASS |
| nginx `default_server` fix (sed) tested on a sample config | PASS |
| `bucket-policy.json` valid JSON | PASS |
| `compose.yaml`, `ci.yml`, `playbook.yml`, all Kubernetes YAML: parsed as valid YAML | PASS |
| Projects dashboard: 8 projects, all 14 sections, gate blocks without ticks/URL, accepts a valid URL, rubric clamps scores, completion saved | PASS |
| Stage 1 test suite re-run (progress kept, links, no JS errors) | PASS |

## Not verified (no access here): please report anything that fails
- `docker build` / `docker compose up`, `terraform init/validate/apply`, `ansible-playbook`, `kind` / `kubectl` / `helm` were **not executed**: no Docker, Terraform, Ansible, Kubernetes or AWS access in this environment. They were written and reviewed carefully, including fixes found during review (numeric non-root user `10001` so Kubernetes `runAsNonRoot` works; nginx `default_server` conflict on Amazon Linux).
- AWS prices and Free Tier terms change: check them before creating resources.

---

# Stage 3, part 1 (v6.0): Phase 2 Linux & Bash in depth
- Days 15–41 (24 lessons) now use the 14-part deep format, with Ubuntu 24.04 example outputs, common mistakes, troubleshooting, revision and interview questions.
- Deep "Hindi mein samjho" Hinglish for all 24 lessons.
- Full, ready-to-run scripts added to the Bash lessons: hello.sh, greet.sh, check.sh, service.sh, sitecheck.sh, functions.sh, health.sh.
- Ubuntu vs Red Hat/Amazon Linux differences explained (adduser vs useradd, apt vs dnf, sudo vs wheel group).
- Tests run: all 7 scripts pass `bash -n`; greet.sh, check.sh and hello.sh were also run for real (a missing-USER bug was found and fixed in hello.sh). All 24 Phase 2 days render all sections and the Hinglish box. Earlier test suites passed again with no JavaScript errors.
- Next: Phase 3 (Git), then Python, AWS (latest facts checked online), Docker, CI/CD and IaC, Kubernetes, then the AI lessons and job-ready days.

## Stage 3 complete (v7, 11 Dec 2026)

Added:
- Deep 14-part lessons + Hinglish for Phase 6 Docker (deep6.js), Phase 7 CI/CD & IaC (deep7.js), Phase 8 Kubernetes & Monitoring and Phase 9 Job Ready (deep8.js).
- Hinglish "Hindi mein samjho" for all 26 AI lessons (deep9.js, shown in the AI lesson view when the toggle is on).
- All 154 lessons now have deep content and Hinglish.
- Facts checked for current wording: Terraform S3 native state locking (use_lockfile, 1.10+), EKS Pod Identity, AWS AI Practitioner exam code AIF-C01. Prices and exam fees are not stated; the lessons tell the learner to check the official pages.

Tests run (real):
- Browser test (Playwright, 390 px phone size): all 154 lesson days show "What is it?", "Expected output", "Interview questions" and "Hindi mein samjho"; all 26 AI lessons show Hinglish; no JavaScript errors.
- Stage 1 suite (test4) and projects suite (test5) passed again; saved progress key unchanged.
- YAML in lesson code (GitHub Actions, Compose, Ansible playbook, Kubernetes manifests) parsed with a YAML parser.

Not tested here: Jenkins, Terraform, Ansible, kubectl/kind, Helm, EKS, Prometheus/Grafana commands against real systems; a real phone install.

## v8 (13 Dec 2026): 3-level days, Phase 1

Fixes:
- Progress: days only advanced after tapping a button at the very bottom. Now each day has a 7-step progress bar at the top; when all steps are done a "complete Day N and open Day N+1" button appears. The home page shows "Continue: Day N" and "Last completed". A weekly backup reminder explains that the website, offline file and phone keep separate progress.

New day format (Phase 1, days 1–13, 12 lessons):
- Learning target (what, why, job use, "after today you can").
- 4-hour plan with per-block timers (morning 2 h + evening 2 h).
- Warm-up: 5 recall questions from 1, 2, 3, 7, 14 and 30 days back.
- 🟢 Basic → 🟡 Medium → 🔴 Mastery, each with Hinglish teaching, guided demo commands with expected output, a lab or break-and-fix, and a 3-question quiz; pass 2/3 to unlock the next level; retry allowed.
- "Explain it back" box per level with a copy-ready AI check prompt.
- Job ticket lab (ChaiCloud practice company): ticket ID, priority, requester, acceptance criteria, safety rules, hints, deliverables, self-check rubric.
- Daily stand-up (English) and final check quiz. Old 14-part notes kept as collapsible reference.
- Practice company: Windows laptop = ws-irfan, WSL Ubuntu = srv-01 (Day 13). More servers come in Phase 2.

Tests run (real): new browser flow test (layout, locked levels, fail→retry, unlock, ticket blocked until rubric ticked, stand-up, 7/7, timer, complete → Day 2, warm-up uses Day 1, home Continue, progress persists after reload, all 12 Phase 1 lesson days render, Day 16 still uses the older layout), no JS errors; test4 (progress kept, import, links), test5 (projects) passed. test4's two "deep 14 parts on Day 2" checks now fail by design: that content moved into the collapsed Reference notes.
Not tested: the PowerShell/WSL commands on a real Windows laptop (they were written and checked by reading; please report any command that errors).

## v8.1–v8.14 (13 Dec 2026): 3-level format for every lesson day (Phases 1–9)

- All 154 lesson days now use the v8 format: learning target, 4-hour plan, warm-up, Basic → Medium → Mastery, ticket lab, stand-up and final check. The 26 revision/final days keep their own layout.
- Every level has a simple-English explanation first ("📘 In simple English"), then a funny Hinglish explanation ("😄 Ab Hinglish mein").
- Phases added in this round: 5 AWS (Days 85–111), 6 Docker (113–132), 7 CI/CD, Terraform, Ansible, YAML (134–153), 8 Kubernetes and monitoring (155–174), 9 Job ready (176–179).
- Security rules followed throughout: no chmod 777, no hard-coded or stored cloud keys (SSO profiles, instance roles, GitHub OIDC), no public databases, no secrets in Git (Vault, Compose secrets, Kubernetes Secret warnings), least-privilege security groups (no open SSH; Session Manager), downloads verified with checksums, versions pinned.
- AWS facts checked on the web on 13 Dec 2026: Free plan credits and duration, eligible instance types, that public IPv4 is charged, and that Free plan accounts can only use selected services. Every lab that creates paid resources has a teardown step. EKS is an optional, time-boxed lab.
- No guarantee of employment is claimed anywhere; Phase 9 says so explicitly.
- Progress storage key unchanged (cdc180-v1); existing progress is kept.

Tests run (real, in a headless browser): every day 1–180 renders without JS errors; all 154 lesson days have the v8 format and English boxes; v8 flow test, projects test and progress/import/links test pass; the offline single file renders Days 145 and 176 without errors. Python-only and YAML demo outputs in Phases 7–9 (DORA maths, flaky-test sample, error budget and burn-rate maths, percentiles, YAML parsing, career keyword check) were run and the shown outputs match.
Not tested: AWS, Docker, Kubernetes, Terraform, Ansible, Jenkins, Helm, Prometheus/Grafana/Loki commands against real systems (sample outputs are realistic examples, and IDs, versions and timings will differ), the PowerShell/WSL commands on a real Windows laptop, and a real phone install. Tool versions in the commands were current as far as known in Dec 2026; check each tool's latest release before installing.
