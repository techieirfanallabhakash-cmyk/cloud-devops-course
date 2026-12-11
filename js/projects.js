// 8 real projects that build on each other. Generated from tested source files.
window.PROJ = [
{
"n": 1,
"t": "Linux server monitoring and automated backup",
"unlock": 42,
"level": "Beginner",
"objective": "Build two Bash tools that every server needs: a health monitor that warns when disk, memory or CPU load is too high, and a backup script that creates verified, dated backups and deletes old ones automatically.",
"problem": "Small companies often find out a server is full or broken only when customers complain, and many have no tested backups. You will automate both checks so problems are found early and data can be restored.",
"diagram": "+-------------------- Ubuntu (WSL) / Linux server --------------------+\n|                                                                     |\n|  cron (every 5 min) --> sysmon.sh --> checks df, /proc/meminfo,     |\n|                              |         /proc/loadavg                 |\n|                              v                                       |\n|                        ~/sysmon/sysmon.log  <-- logrotate (weekly)   |\n|                                                                     |\n|  cron (daily 02:00) --> backup.sh SRC --> ~/backups/NAME-DATE.tar.gz |\n|                              |-- verifies archive (tar -t)           |\n|                              '-- keeps newest 7, deletes older       |\n+---------------------------------------------------------------------+",
"tools": [
"Ubuntu on WSL",
"Bash",
"cron",
"tar",
"logrotate",
"Git + GitHub"
],
"prereq": [
"Days 15–41 (Linux and Bash)",
"A GitHub account with SSH key set up (Day 47)"
],
"steps": [
"Create the repo folder: mkdir -p ~/projects/linux-monitor-backup && cd ~/projects/linux-monitor-backup && git init",
"Create sysmon.sh and backup.sh with the code below (nano sysmon.sh). Read every line and its comment.",
"Make them executable: chmod +x sysmon.sh backup.sh",
"Test the monitor: ./sysmon.sh then echo $? (0 = all OK, 1 = a warning). Try DISK_LIMIT=1 ./sysmon.sh to force a warning and see exit code 1.",
"Test the backup: mkdir -p ~/demo-data && echo hello > ~/demo-data/file.txt, then ./backup.sh ~/demo-data ~/backups 3. Run it 4 times and check that only 3 backups stay: ls ~/backups",
"Practise a restore (the most important test): mkdir /tmp/restore && tar -xzf ~/backups/$(ls -t ~/backups | head -1) -C /tmp/restore && cat /tmp/restore/demo-data/file.txt",
"Schedule both with crontab -e (use YOUR username in the paths): */5 * * * * /home/irfan/projects/linux-monitor-backup/sysmon.sh >/dev/null 2>&1   and   0 2 * * * /home/irfan/projects/linux-monitor-backup/backup.sh /home/irfan/demo-data /home/irfan/backups 7 >> /home/irfan/backups/backup.log 2>&1",
"Add log rotation: copy sysmon.logrotate to /etc/logrotate.d/sysmon (change the username inside), then test: sudo logrotate -d /etc/logrotate.d/sysmon",
"Write the README (template below), add a .gitignore with *.log, commit and push to GitHub."
],
"files": [
[
"sysmon.sh",
"Health monitor. set -euo pipefail makes the script stop on errors and unset variables. It reads disk use from df, memory from /proc/meminfo (MemAvailable is what apps can really use), and load from /proc/loadavg. It writes each result to a log and exits 1 if anything crosses a limit, so cron or CI can detect a problem.",
"#!/usr/bin/env bash\n# sysmon.sh - check disk, memory and load; log the result; warn when limits are crossed.\n# Usage: ./sysmon.sh            (uses default limits)\n#        DISK_LIMIT=70 ./sysmon.sh\nset -euo pipefail\n\nDISK_LIMIT=\"${DISK_LIMIT:-80}\"      # percent\nMEM_LIMIT=\"${MEM_LIMIT:-90}\"        # percent\nLOG_FILE=\"${LOG_FILE:-$HOME/sysmon/sysmon.log}\"\nmkdir -p \"$(dirname \"$LOG_FILE\")\"\n\nnow() { date '+%F %T'; }\nlog() { echo \"$(now) $*\" | tee -a \"$LOG_FILE\"; }\n\nstatus=0\n\n# Disk usage of the root filesystem, as a number without the % sign\ndisk_pct=$(df -P / | awk 'NR==2 {gsub(\"%\",\"\",$5); print $5}')\nif [ \"$disk_pct\" -ge \"$DISK_LIMIT\" ]; then\n  log \"WARNING disk=${disk_pct}% (limit ${DISK_LIMIT}%)\"; status=1\nelse\n  log \"OK disk=${disk_pct}%\"\nfi\n\n# Memory used percent = (total - available) / total\nmem_pct=$(awk '/MemTotal/ {t=$2} /MemAvailable/ {a=$2} END {printf \"%d\", (t-a)*100/t}' /proc/meminfo)\nif [ \"$mem_pct\" -ge \"$MEM_LIMIT\" ]; then\n  log \"WARNING memory=${mem_pct}% (limit ${MEM_LIMIT}%)\"; status=1\nelse\n  log \"OK memory=${mem_pct}%\"\nfi\n\n# Load average (1 minute) compared with number of CPUs\nload1=$(cut -d ' ' -f1 /proc/loadavg)\ncpus=$(nproc)\nif awk -v l=\"$load1\" -v c=\"$cpus\" 'BEGIN {exit !(l > c)}'; then\n  log \"WARNING load=${load1} cpus=${cpus}\"; status=1\nelse\n  log \"OK load=${load1} cpus=${cpus}\"\nfi\n\nexit \"$status\""
],
[
"backup.sh",
"Backup tool. It checks the source exists, creates a dated .tar.gz, verifies the archive can be read with tar -t, and keeps only the newest KEEP backups. -- after rm protects against strange file names.",
"#!/usr/bin/env bash\n# backup.sh - make a dated, compressed backup of a folder and keep only the newest N backups.\n# Usage: ./backup.sh /path/to/folder [/path/to/backups] [keep]\nset -euo pipefail\n\nSRC=\"${1:?Usage: backup.sh SOURCE_DIR [DEST_DIR] [KEEP]}\"\nDEST=\"${2:-$HOME/backups}\"\nKEEP=\"${3:-7}\"\n\nif [ ! -d \"$SRC\" ]; then\n  echo \"ERROR: source folder '$SRC' does not exist\" >&2\n  exit 2\nfi\nmkdir -p \"$DEST\"\n\nname=\"$(basename \"$SRC\")-$(date +%F_%H%M%S).tar.gz\"\ntar -czf \"$DEST/$name\" -C \"$(dirname \"$SRC\")\" \"$(basename \"$SRC\")\"\n\n# Check the archive can be read (a backup you can't restore is not a backup)\ntar -tzf \"$DEST/$name\" > /dev/null\necho \"$(date '+%F %T') OK created $DEST/$name ($(du -h \"$DEST/$name\" | cut -f1))\"\n\n# Delete old backups: list newest first, skip the first KEEP, delete the rest\nls -1t \"$DEST\"/\"$(basename \"$SRC\")\"-*.tar.gz 2>/dev/null | tail -n +\"$((KEEP + 1))\" | while read -r old; do\n  rm -f -- \"$old\"\n  echo \"$(date '+%F %T') deleted old backup $old\"\ndone"
],
[
"sysmon.logrotate",
"Log rotation rule: rotate weekly, keep 4 old logs, compress them. Without this, logs grow until the disk is full (Troubleshooting lab incident!).",
"/home/irfan/sysmon/*.log {\n    weekly\n    rotate 4\n    compress\n    missingok\n    notifempty\n}"
]
],
"output": "$ ./sysmon.sh\n2026-12-11 09:13:42 OK disk=17%\n2026-12-11 09:13:42 OK memory=31%\n2026-12-11 09:13:42 OK load=0.20 cpus=8\n$ ./backup.sh ~/demo-data ~/backups 3\n2026-12-11 09:20:01 OK created /home/irfan/backups/demo-data-2026-12-11_092001.tar.gz (4.0K)\n2026-12-11 09:20:01 deleted old backup /home/irfan/backups/demo-data-2026-12-11_091501.tar.gz",
"testing": [
"bash -n sysmon.sh backup.sh (syntax check, no output = OK)",
"DISK_LIMIT=1 ./sysmon.sh; echo $? must print 1",
"./backup.sh /does/not/exist must print an ERROR and exit 2",
"Run backup 4 times with KEEP=3; exactly 3 archives must remain",
"Restore one backup and compare the file content",
"After 10 minutes, check cron ran: tail ~/sysmon/sysmon.log"
],
"trouble": [
[
"Cron job doesn't run",
"Use full paths in crontab, redirect output with 2>&1, and check grep CRON /var/log/syslog. On WSL, cron may not run unless systemd is on or you run sudo service cron start."
],
[
"'Permission denied' when running the script",
"chmod +x sysmon.sh backup.sh"
],
[
"'integer expression expected'",
"A value was empty or had a % sign. Run the awk/df line alone to see what it returns."
],
[
"Backups fill the disk",
"Lower KEEP, back up only needed folders, and copy backups to another place (later: S3)."
]
],
"security": [
"Scripts run as your normal user, not root",
"No passwords or keys in scripts or the repo",
"Backups folder permissions: chmod 700 ~/backups",
"Logs and backups are in .gitignore",
"rm uses -- and a fixed name pattern, so it can't delete the wrong files"
],
"cost": "₹0. Everything runs on your laptop. Disk space is the only cost: check du -sh ~/backups.",
"cleanup": [
"crontab -e and delete the two lines when you no longer need them",
"rm -rf ~/demo-data /tmp/restore (keep the project code on GitHub)"
],
"readme": "# Linux server monitoring and automated backup\n\n## What it does\nMonitors disk, memory and CPU load every 5 minutes and logs warnings. Creates daily verified backups and keeps only the newest 7.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\n```bash\nchmod +x sysmon.sh backup.sh\n./sysmon.sh\n./backup.sh /path/to/folder ~/backups 7\n```\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n",
"interview": "I built two Bash tools for basic server reliability. The monitor checks disk, memory and load and exits with code 1 when a limit is crossed, so cron or a CI job can act on it. The backup script creates dated archives, verifies each archive can be read, and rotates old backups. I scheduled both with cron using absolute paths and added logrotate so the logs can't fill the disk. The most important lesson: a backup is only real if you have tested restoring it.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"sysmon.sh shows OK lines and returns exit code 0",
"Forced warning (DISK_LIMIT=1) returns exit code 1",
"backup.sh keeps only the newest N backups",
"I restored a backup and checked the file",
"Both cron jobs are scheduled with full paths",
"logrotate rule tested with logrotate -d",
"README with diagram and real output pushed to GitHub"
]
},
{
"n": 2,
"t": "Python infrastructure monitoring tool",
"unlock": 84,
"level": "Beginner+",
"objective": "Rewrite the monitor in Python with a JSON config file, website checks, proper logging, exit codes and automated tests with pytest.",
"problem": "Bash is great for small checks, but real tools need configuration, website checks, clean logs and tests so they can be trusted and changed safely.",
"diagram": "config.json --> monitor.py --+--> disk (shutil.disk_usage)\n                             +--> memory (/proc/meminfo)\n                             +--> websites (requests.get with timeout)\n                             |\n                             +--> monitor.log + screen (logging)\n                             '--> exit code 0 (OK) / 1 (problem) / 2 (bad config)\npytest --> test_monitor.py (fake network, fake meminfo)",
"tools": [
"Python 3 + venv",
"requests",
"pytest",
"logging, argparse, json",
"Git + GitHub"
],
"prereq": [
"Days 57–83 (Python)",
"Project 1 finished"
],
"steps": [
"mkdir -p ~/projects/python-monitor && cd ~/projects/python-monitor && git init",
"python3 -m venv venv && source venv/bin/activate",
"Create requirements.txt, then pip install -r requirements.txt",
"Create monitor.py, config.json and test_monitor.py from the code below.",
"Run the tests: pytest -q (all must pass).",
"Run the tool: python3 monitor.py, then echo $?",
"Break it on purpose: add \"https://this-site-does-not-exist.example\" to sites in config.json and run again. You should see an ERROR line and exit code 1.",
"Break the config: put a missing comma in config.json. The tool must print a clear error and exit 2, not crash with a long traceback.",
"Schedule it with cron using the venv's Python: */10 * * * * cd /home/irfan/projects/python-monitor && venv/bin/python monitor.py >/dev/null 2>&1",
"Add .gitignore (venv/, __pycache__/, *.log), write the README and push."
],
"files": [
[
"monitor.py",
"The tool. load_config adds safe defaults. memory_percent reads /proc/meminfo. check_site always uses a timeout and turns network errors into a 'down' result instead of crashing. main() sets up logging to a file and the screen and returns an exit code for automation.",
"\"\"\"monitor.py - check disk, memory and websites; log results; exit 1 if anything is wrong.\n\nUsage:\n    python3 monitor.py                 # uses config.json\n    python3 monitor.py --config my.json\n\"\"\"\nimport argparse\nimport json\nimport logging\nimport shutil\nimport sys\nimport time\n\nimport requests\n\nlog = logging.getLogger(\"monitor\")\n\n\ndef load_config(path):\n    with open(path) as f:\n        cfg = json.load(f)\n    cfg.setdefault(\"disk_limit\", 80)\n    cfg.setdefault(\"memory_limit\", 90)\n    cfg.setdefault(\"sites\", [])\n    cfg.setdefault(\"timeout\", 5)\n    return cfg\n\n\ndef disk_percent(path=\"/\"):\n    total, used, _free = shutil.disk_usage(path)\n    return round(used / total * 100, 1)\n\n\ndef memory_percent(meminfo_path=\"/proc/meminfo\"):\n    \"\"\"Read Linux /proc/meminfo and return used memory percent.\"\"\"\n    values = {}\n    with open(meminfo_path) as f:\n        for line in f:\n            key, value = line.split(\":\", 1)\n            values[key] = int(value.split()[0])  # kB\n    total, available = values[\"MemTotal\"], values[\"MemAvailable\"]\n    return round((total - available) / total * 100, 1)\n\n\ndef check_site(url, timeout=5):\n    start = time.time()\n    try:\n        r = requests.get(url, timeout=timeout)\n        ok = r.status_code < 400\n        code = r.status_code\n    except requests.RequestException as e:\n        ok, code = False, type(e).__name__\n    return {\"site\": url, \"up\": ok, \"status\": code, \"seconds\": round(time.time() - start, 3)}\n\n\ndef run(cfg):\n    problems = 0\n    d = disk_percent()\n    if d >= cfg[\"disk_limit\"]:\n        log.warning(\"disk=%s%% over limit %s%%\", d, cfg[\"disk_limit\"])\n        problems += 1\n    else:\n        log.info(\"disk=%s%% ok\", d)\n\n    m = memory_percent()\n    if m >= cfg[\"memory_limit\"]:\n        log.warning(\"memory=%s%% over limit %s%%\", m, cfg[\"memory_limit\"])\n        problems += 1\n    else:\n        log.info(\"memory=%s%% ok\", m)\n\n    for url in cfg[\"sites\"]:\n        res = check_site(url, cfg[\"timeout\"])\n        if res[\"up\"]:\n            log.info(\"site %s up status=%s %.2fs\", url, res[\"status\"], res[\"seconds\"])\n        else:\n            log.error(\"site %s DOWN status=%s\", url, res[\"status\"])\n            problems += 1\n    return problems\n\n\ndef main(argv=None):\n    p = argparse.ArgumentParser(description=\"Simple server and website monitor\")\n    p.add_argument(\"--config\", default=\"config.json\")\n    p.add_argument(\"--log-file\", default=\"monitor.log\")\n    args = p.parse_args(argv)\n\n    logging.basicConfig(\n        level=logging.INFO,\n        format=\"%(asctime)s %(levelname)s %(message)s\",\n        handlers=[logging.FileHandler(args.log_file), logging.StreamHandler()],\n    )\n    try:\n        cfg = load_config(args.config)\n    except (OSError, json.JSONDecodeError) as e:\n        log.error(\"cannot read config %s: %s\", args.config, e)\n        return 2\n    problems = run(cfg)\n    log.info(\"finished with %d problem(s)\", problems)\n    return 1 if problems else 0\n\n\nif __name__ == \"__main__\":\n    sys.exit(main())"
],
[
"config.json",
"Settings live outside the code, so you can change limits and sites without editing Python.",
"{\n  \"disk_limit\": 80,\n  \"memory_limit\": 90,\n  \"timeout\": 5,\n  \"sites\": [\"https://example.com\", \"https://github.com\"]\n}"
],
[
"test_monitor.py",
"Tests. tmp_path makes a fake meminfo file. monkeypatch replaces requests.get, so tests don't need the internet and always give the same result.",
"import json\n\nimport requests\n\nimport monitor\n\n\ndef test_memory_percent(tmp_path):\n    f = tmp_path / \"meminfo\"\n    f.write_text(\"MemTotal:       1000 kB\\nMemFree:  100 kB\\nMemAvailable:    250 kB\\n\")\n    assert monitor.memory_percent(str(f)) == 75.0\n\n\ndef test_disk_percent_is_between_0_and_100():\n    assert 0 <= monitor.disk_percent(\"/\") <= 100\n\n\ndef test_config_defaults(tmp_path):\n    f = tmp_path / \"c.json\"\n    f.write_text(json.dumps({\"sites\": []}))\n    cfg = monitor.load_config(str(f))\n    assert cfg[\"disk_limit\"] == 80 and cfg[\"memory_limit\"] == 90\n\n\ndef test_check_site_down(monkeypatch):\n    def boom(*a, **k):\n        raise requests.ConnectionError(\"no network\")\n    monkeypatch.setattr(monitor.requests, \"get\", boom)\n    res = monitor.check_site(\"https://example.invalid\")\n    assert res[\"up\"] is False and res[\"status\"] == \"ConnectionError\"\n\n\ndef test_check_site_up(monkeypatch):\n    class R:\n        status_code = 200\n    monkeypatch.setattr(monitor.requests, \"get\", lambda *a, **k: R())\n    assert monitor.check_site(\"https://example.com\")[\"up\"] is True"
],
[
"requirements.txt",
"Packages to install.",
"requests>=2.31\npytest>=8"
]
],
"output": "$ pytest -q\n.....                                                       [100%]\n5 passed in 0.11s\n$ python3 monitor.py\n2026-12-11 10:00:01,120 INFO disk=21.4% ok\n2026-12-11 10:00:01,121 INFO memory=34.0% ok\n2026-12-11 10:00:01,560 INFO site https://example.com up status=200 0.44s\n2026-12-11 10:00:02,010 INFO site https://github.com up status=200 0.45s\n2026-12-11 10:00:02,010 INFO finished with 0 problem(s)",
"testing": [
"pytest -q: 5 passed",
"A bad site gives exit code 1",
"A broken config.json gives exit code 2 and a clear message",
"monitor.log contains timestamps and levels"
],
"trouble": [
[
"ModuleNotFoundError: requests",
"Activate the venv: source venv/bin/activate"
],
[
"Site check hangs",
"Make sure timeout is set (it is in config.json)"
],
[
"Tests fail only on your laptop",
"Read the assertion message; run one test with pytest -k memory -v"
]
],
"security": [
"No secrets in config.json (if you add API tokens later, use environment variables)",
"venv/ and logs in .gitignore",
"All network calls have a timeout"
],
"cost": "₹0. Runs locally.",
"cleanup": [
"Remove the cron line when finished",
"deactivate the venv"
],
"readme": "# Python infrastructure monitor\n\n## What it does\nChecks disk, memory and websites from a JSON config, logs results and returns exit codes for automation. Tested with pytest.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\n```bash\npython3 -m venv venv && source venv/bin/activate\npip install -r requirements.txt\npytest -q\npython3 monitor.py --config config.json\n```\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n",
"interview": "I built a Python monitoring tool that reads a JSON config, checks disk, memory and website availability, and logs results with timestamps. Every network call has a timeout, and errors become clear 'down' results instead of crashes. Exit codes let cron or CI act on problems. I wrote pytest tests using monkeypatch to fake the network, so the tests are fast and reliable.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"All 5 tests pass",
"Tool returns 0, 1 and 2 in the right situations",
"Logs go to monitor.log and the screen",
"Scheduled with cron using venv/bin/python",
"README with diagram and real output pushed to GitHub"
]
},
{
"n": 3,
"t": "AWS static website on S3",
"unlock": 97,
"level": "Intermediate",
"objective": "Host your personal portfolio website on Amazon S3 and deploy it with one script using the AWS CLI. Then delete everything with a cleanup script.",
"problem": "A simple website doesn't need a server. S3 can serve static files cheaply. Companies use the same pattern for documentation sites and front-end apps.",
"diagram": "Your laptop (WSL)                         AWS (ap-south-1)\n+----------------+   aws s3 sync    +-----------------------------------+\n| site/          | ---------------> | S3 bucket  irfan-portfolio-2026   |\n|  index.html    |                  |  - static website hosting ON      |\n|  error.html    |                  |  - bucket policy: public GET only |\n| deploy.sh      |                  +-----------------+-----------------+\n+----------------+                                    |\n                                                      v  HTTP\n                                  Visitors: http://BUCKET.s3-website.ap-south-1.amazonaws.com",
"tools": [
"AWS account (with budget alert)",
"AWS CLI v2",
"S3",
"Bash"
],
"prereq": [
"Days 85–96 (AWS account, IAM, CLI, S3)",
"AWS CLI configured with your IAM user (not root)"
],
"steps": [
"mkdir -p ~/projects/aws-s3-website/site && cd ~/projects/aws-s3-website && git init",
"Create site/index.html and site/error.html (edit the text to describe yourself).",
"Create bucket-policy.json, deploy.sh and cleanup.sh from the code below. chmod +x *.sh",
"Choose a globally unique bucket name, e.g. irfan-portfolio-2026-xyz (lowercase, no spaces).",
"Deploy: ./deploy.sh irfan-portfolio-2026-xyz",
"Open the printed URL in your browser. Then open URL/missing to see your error page.",
"Change index.html, run deploy.sh again, and refresh: the site updates.",
"Take screenshots for your README, then run ./cleanup.sh irfan-portfolio-2026-xyz",
"Push the code (not any AWS keys) to GitHub."
],
"files": [
[
"deploy.sh",
"Shows which AWS identity is used (a safety check), creates the bucket if needed, allows public reading for this bucket only, adds the bucket policy, turns on website hosting and uploads files with sync --delete (removes files you deleted locally).",
"#!/usr/bin/env bash\n# deploy.sh - create (if needed) and publish an S3 static website.\n# Usage: ./deploy.sh my-unique-bucket-name [region]\nset -euo pipefail\n\nBUCKET=\"${1:?Usage: deploy.sh BUCKET_NAME [REGION]}\"\nREGION=\"${2:-ap-south-1}\"\n\necho \"Using AWS identity:\"\naws sts get-caller-identity --query Arn --output text\n\nif ! aws s3api head-bucket --bucket \"$BUCKET\" 2>/dev/null; then\n  echo \"Creating bucket $BUCKET in $REGION\"\n  aws s3api create-bucket --bucket \"$BUCKET\" --region \"$REGION\" \\\n    --create-bucket-configuration LocationConstraint=\"$REGION\"\nfi\n\n# Allow public read for THIS bucket only (website files must be public)\naws s3api put-public-access-block --bucket \"$BUCKET\" --public-access-block-configuration \\\n  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false\n\nsed \"s/BUCKET_NAME/$BUCKET/\" bucket-policy.json > /tmp/policy.json\naws s3api put-bucket-policy --bucket \"$BUCKET\" --policy file:///tmp/policy.json\n\naws s3 website \"s3://$BUCKET/\" --index-document index.html --error-document error.html\naws s3 sync site/ \"s3://$BUCKET/\" --delete\n\necho \"Website: http://$BUCKET.s3-website.$REGION.amazonaws.com\""
],
[
"bucket-policy.json",
"Allows anyone to GET (read) objects in this bucket. Nothing else: no listing, no upload, no delete. BUCKET_NAME is replaced by deploy.sh.",
"{\n  \"Version\": \"2012-10-17\",\n  \"Statement\": [\n    {\n      \"Sid\": \"PublicReadForWebsite\",\n      \"Effect\": \"Allow\",\n      \"Principal\": \"*\",\n      \"Action\": \"s3:GetObject\",\n      \"Resource\": \"arn:aws:s3:::BUCKET_NAME/*\"\n    }\n  ]\n}"
],
[
"cleanup.sh",
"Deletes all objects and then the bucket, which stops all costs.",
"#!/usr/bin/env bash\n# cleanup.sh - delete all files and the bucket (stops all costs for this project).\nset -euo pipefail\nBUCKET=\"${1:?Usage: cleanup.sh BUCKET_NAME}\"\naws s3 rm \"s3://$BUCKET\" --recursive\naws s3api delete-bucket --bucket \"$BUCKET\"\necho \"Deleted bucket $BUCKET\""
],
[
"site/index.html",
"Your page. Keep it simple; the project is about deployment.",
"<!DOCTYPE html>\n<html lang=\"en\">\n<head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Irfan | DevOps</title>\n<style>body{font-family:system-ui,sans-serif;max-width:680px;margin:40px auto;padding:0 16px;line-height:1.6}h1{color:#0f766e}</style></head>\n<body>\n<h1>Irfan · Junior DevOps Engineer</h1>\n<p>From retail outlet management to cloud and automation. I build with Linux, Bash, Python, AWS, Docker and CI/CD.</p>\n<h2>Projects</h2>\n<ul><li>Linux server monitoring and backup</li><li>Python infrastructure monitor</li><li>This website: hosted on Amazon S3, deployed with the AWS CLI</li></ul>\n</body></html>"
]
],
"output": "$ ./deploy.sh irfan-portfolio-2026-xyz\nUsing AWS identity:\narn:aws:iam::123456789012:user/irfan\nCreating bucket irfan-portfolio-2026-xyz in ap-south-1\nupload: site/index.html to s3://irfan-portfolio-2026-xyz/index.html\nupload: site/error.html to s3://irfan-portfolio-2026-xyz/error.html\nWebsite: http://irfan-portfolio-2026-xyz.s3-website.ap-south-1.amazonaws.com",
"testing": [
"curl -I http://BUCKET.s3-website.ap-south-1.amazonaws.com returns 200",
"curl -I .../nothing returns 404 and shows error.html",
"aws s3 ls s3://BUCKET shows exactly your files"
],
"trouble": [
[
"403 Forbidden",
"The public access block or bucket policy wasn't applied. Re-run deploy.sh and check: aws s3api get-bucket-policy --bucket BUCKET"
],
[
"BucketAlreadyExists",
"The name is taken worldwide. Choose another name."
],
[
"IllegalLocationConstraintException",
"For us-east-1 you must remove --create-bucket-configuration; this script is for ap-south-1 and other regions."
],
[
"AccessDenied on create-bucket",
"Your IAM user lacks S3 permissions. Check with aws sts get-caller-identity and your IAM policy."
]
],
"security": [
"Only website files are in this bucket, never backups or private data",
"Policy allows only s3:GetObject (read), nothing else",
"Block public ACLs stays ON; only the bucket policy makes it public",
"AWS keys are in ~/.aws, never in the repo",
"For real sites, use CloudFront with HTTPS (S3 website endpoints are HTTP only)"
],
"cost": "Very small: S3 storage and requests for a tiny site are usually a few rupees per month or covered by free usage, but check current S3 pricing, your remaining Free Tier credits, and keep your $1 budget alert. Delete the bucket after the demo.",
"cleanup": [
"./cleanup.sh BUCKET",
"Check in the S3 console that the bucket is gone",
"Check Billing > Bills the next day"
],
"readme": "# AWS S3 static website\n\n## What it does\nMy portfolio site hosted on Amazon S3 static website hosting, deployed and removed with AWS CLI scripts.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\n```bash\n./deploy.sh my-unique-bucket ap-south-1\n./cleanup.sh my-unique-bucket\n```\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n",
"interview": "I hosted a static website on S3 and automated it with the AWS CLI. The script checks the AWS identity first, creates the bucket, applies a bucket policy that allows only public reads of objects, enables website hosting and syncs files. I kept public ACLs blocked and documented that S3 website endpoints are HTTP only, so for production I would put CloudFront with HTTPS in front. I always run a cleanup script to avoid costs.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"Site opened in the browser from the S3 website URL",
"404 page works",
"Redeploy updated the site",
"Screenshots saved for README",
"cleanup.sh deleted the bucket",
"Billing checked next day",
"README with diagram pushed (no keys)"
]
},
{
"n": 4,
"t": "Deploy a Python web app on EC2 (nginx + gunicorn + systemd)",
"unlock": 111,
"level": "Intermediate",
"objective": "Deploy status-app (a small website-status service you'll reuse in every later project) on an EC2 server the way real companies do: gunicorn runs the app, systemd keeps it running, nginx sits in front as a reverse proxy.",
"problem": "Running python app.py in a terminal stops when you log out and is not safe for production. You need a process manager, a proper web server and a locked-down firewall.",
"diagram": "Internet\n   |  HTTP :80\n   v\n+------------------ EC2 (Amazon Linux 2023, t3.micro) ------------------+\n| Security group: 80 from anywhere, 22 only from MY IP                  |\n|                                                                       |\n|  nginx :80  --proxy_pass-->  gunicorn 127.0.0.1:8000 (2 workers)      |\n|                                   |  managed by systemd (status-app)  |\n|                                   v                                   |\n|                               app.py (Flask) --> checks SITES         |\n+-----------------------------------------------------------------------+",
"tools": [
"EC2",
"Amazon Linux 2023",
"Python, Flask, gunicorn",
"nginx",
"systemd",
"scp/ssh"
],
"prereq": [
"Days 85–110 (EC2, security groups, nginx on EC2)",
"Project 3 finished"
],
"steps": [
"On your laptop: mkdir -p ~/projects/status-app/deploy && cd ~/projects/status-app && git init",
"Create app.py, requirements.txt, requirements-dev.txt and test_app.py (code below). Test locally in a venv: pip install -r requirements.txt -r requirements-dev.txt && pytest -q && python3 app.py, then open http://localhost:8000",
"Create deploy/status-app.service, deploy/nginx-status-app.conf and deploy/setup-ec2.sh.",
"Launch EC2: Amazon Linux 2023, t3.micro (paid from Free Tier credits on new accounts), your key pair, security group with SSH from My IP and HTTP from anywhere.",
"Copy the project: scp -i ~/.ssh/mykey.pem -r app.py requirements.txt deploy ec2-user@PUBLIC-IP:~/status-app/",
"Connect: ssh -i ~/.ssh/mykey.pem ec2-user@PUBLIC-IP, then cd status-app && sudo ./deploy/setup-ec2.sh",
"Open http://PUBLIC-IP in your browser. You should see JSON results.",
"Prove systemd works: sudo systemctl restart status-app; sudo kill the gunicorn process (sudo pkill -f gunicorn) and see systemd start it again within seconds (systemctl status status-app).",
"Read logs: journalctl -u status-app -n 20 and sudo tail /var/log/nginx/access.log",
"Screenshots for README, then terminate the instance."
],
"files": [
[
"app.py",
"Flask app with 3 endpoints. / checks each site with a timeout. /health is a fast check for load balancers and Kubernetes. /metrics exposes Prometheus metrics (used in Project 8). Settings come from environment variables (12-factor style). Redis is optional (Project 5).",
"\"\"\"status-app: a small website-status service.\n\nEndpoints:\n  /         check every site in SITES and return JSON results\n  /health   liveness check for load balancers, Docker and Kubernetes\n  /metrics  Prometheus metrics\nSettings (environment variables):\n  SITES      comma-separated URLs (default: https://example.com,https://github.com)\n  REDIS_URL  optional, e.g. redis://redis:6379/0 to count total checks\n\"\"\"\nimport os\nimport time\n\nimport requests\nfrom flask import Flask, jsonify\nfrom prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest\n\napp = Flask(__name__)\n\nSITES = [s.strip() for s in os.environ.get(\"SITES\", \"https://example.com,https://github.com\").split(\",\") if s.strip()]\nCHECKS = Counter(\"status_checks_total\", \"Number of site checks\", [\"site\", \"result\"])\nLATENCY = Histogram(\"status_check_seconds\", \"Time taken to check a site\", [\"site\"])\n\n_redis = None\nif os.environ.get(\"REDIS_URL\"):\n    import redis  # only needed when REDIS_URL is set\n    _redis = redis.Redis.from_url(os.environ[\"REDIS_URL\"], socket_timeout=2)\n\n\ndef check(url, timeout=5):\n    start = time.time()\n    try:\n        r = requests.get(url, timeout=timeout)\n        up, code = r.status_code < 400, r.status_code\n    except requests.RequestException as e:\n        up, code = False, type(e).__name__\n    took = time.time() - start\n    LATENCY.labels(url).observe(took)\n    CHECKS.labels(url, \"up\" if up else \"down\").inc()\n    return {\"site\": url, \"up\": up, \"status\": code, \"seconds\": round(took, 3)}\n\n\n@app.get(\"/\")\ndef index():\n    results = [check(s) for s in SITES]\n    total = None\n    if _redis is not None:\n        try:\n            total = _redis.incrby(\"total_checks\", len(results))\n        except Exception:  # Redis down must not break the page\n            total = \"redis unavailable\"\n    return jsonify({\"results\": results, \"total_checks\": total})\n\n\n@app.get(\"/health\")\ndef health():\n    return jsonify(status=\"ok\")\n\n\n@app.get(\"/metrics\")\ndef metrics():\n    return generate_latest(), 200, {\"Content-Type\": CONTENT_TYPE_LATEST}\n\n\nif __name__ == \"__main__\":\n    # Development only. In production use: gunicorn -b 0.0.0.0:8000 app:app\n    app.run(host=\"0.0.0.0\", port=8000)"
],
[
"test_app.py",
"Tests with Flask's test client and a fake requests.get, so no network is needed.",
"import requests\n\nimport app as status_app\n\n\ndef test_health():\n    client = status_app.app.test_client()\n    r = client.get(\"/health\")\n    assert r.status_code == 200 and r.get_json() == {\"status\": \"ok\"}\n\n\ndef test_index_reports_up_and_down(monkeypatch):\n    class Resp:\n        status_code = 200\n\n    def fake_get(url, timeout):\n        if \"down\" in url:\n            raise requests.ConnectionError()\n        return Resp()\n\n    monkeypatch.setattr(status_app.requests, \"get\", fake_get)\n    monkeypatch.setattr(status_app, \"SITES\", [\"https://up.example\", \"https://down.example\"])\n    data = status_app.app.test_client().get(\"/\").get_json()\n    ups = {r[\"site\"]: r[\"up\"] for r in data[\"results\"]}\n    assert ups == {\"https://up.example\": True, \"https://down.example\": False}\n\n\ndef test_metrics_endpoint():\n    r = status_app.app.test_client().get(\"/metrics\")\n    assert r.status_code == 200 and b\"status_checks_total\" in r.data"
],
[
"requirements.txt",
"Runtime packages.",
"flask>=3.0\nrequests>=2.31\ngunicorn>=22\nprometheus-client>=0.20\nredis>=5"
],
[
"deploy/status-app.service",
"systemd unit: runs gunicorn as ec2-user (not root), binds only to 127.0.0.1 so the app is reachable only through nginx, and restarts it if it crashes.",
"[Unit]\nDescription=status-app (gunicorn)\nAfter=network.target\n\n[Service]\nUser=ec2-user\nWorkingDirectory=/opt/status-app\nEnvironment=SITES=https://example.com,https://github.com\nExecStart=/opt/status-app/venv/bin/gunicorn -b 127.0.0.1:8000 -w 2 app:app\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target"
],
[
"deploy/nginx-status-app.conf",
"nginx reverse proxy: listens on port 80 and forwards to gunicorn.",
"server {\n    listen 80 default_server;\n    server_name _;\n\n    location / {\n        proxy_pass http://127.0.0.1:8000;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n        proxy_read_timeout 30s;\n    }\n}"
],
[
"deploy/setup-ec2.sh",
"Installs everything on Amazon Linux 2023 (dnf, not apt), creates a venv, installs the services, tests nginx config with nginx -t, and checks /health at the end.",
"#!/usr/bin/env bash\n# setup-ec2.sh - install status-app on Amazon Linux 2023 behind nginx.\n# Run on the EC2 server from the project folder: sudo ./deploy/setup-ec2.sh\nset -euo pipefail\n\ndnf install -y python3 python3-pip nginx\nmkdir -p /opt/status-app\ncp app.py requirements.txt /opt/status-app/\npython3 -m venv /opt/status-app/venv\n/opt/status-app/venv/bin/pip install --upgrade pip\n/opt/status-app/venv/bin/pip install -r /opt/status-app/requirements.txt\nchown -R ec2-user:ec2-user /opt/status-app\n\ncp deploy/status-app.service /etc/systemd/system/status-app.service\ncp deploy/nginx-status-app.conf /etc/nginx/conf.d/status-app.conf\n# If the main nginx.conf also marks a server as default_server on port 80, remove that flag\n# so our status-app server is the only default (otherwise nginx -t reports a duplicate).\nsed -i -E 's/(listen[[:space:]]+(\\[::\\]:)?80)[[:space:]]+default_server;/\\1;/' /etc/nginx/nginx.conf\n\nnginx -t\nsystemctl daemon-reload\nsystemctl enable --now status-app\nsystemctl enable --now nginx\nsystemctl restart nginx\nsleep 2\ncurl -fsS http://127.0.0.1/health && echo \" <- status-app is reachable through nginx\""
]
],
"output": "$ sudo ./deploy/setup-ec2.sh\n...\nnginx: configuration file /etc/nginx/nginx.conf test is successful\n{\"status\":\"ok\"} <- status-app is reachable through nginx\n$ curl -s http://PUBLIC-IP/\n{\"results\":[{\"seconds\":0.21,\"site\":\"https://example.com\",\"status\":200,\"up\":true},\n {\"seconds\":0.33,\"site\":\"https://github.com\",\"status\":200,\"up\":true}],\"total_checks\":null}",
"testing": [
"pytest -q passes locally (3 tests)",
"curl http://PUBLIC-IP/health returns {\"status\":\"ok\"}",
"Killing gunicorn: systemd restarts it",
"Port 8000 is NOT reachable from your laptop (Test-NetConnection PUBLIC-IP -Port 8000 is False): only nginx is public"
],
"trouble": [
[
"502 Bad Gateway",
"gunicorn is not running: systemctl status status-app and journalctl -u status-app"
],
[
"nginx -t fails with 'duplicate default server'",
"The setup script removes default_server from nginx.conf; check the sed line ran, or edit /etc/nginx/nginx.conf"
],
[
"SSH timeout",
"Security group doesn't allow port 22 from your current IP (your home IP can change)"
],
[
"pip install fails on the server",
"Run sudo dnf install -y python3-pip and check internet access from EC2: curl -I https://pypi.org"
]
],
"security": [
"SSH only from your IP; HTTP 80 open",
"App binds to 127.0.0.1; only nginx is exposed",
"Service runs as ec2-user, not root",
"No AWS keys on the server",
"Key file has chmod 400",
"For production: HTTPS with a certificate (e.g. Let's Encrypt or an ALB with ACM)"
],
"cost": "On new accounts (since July 2025) a t3.micro is paid from your Free Tier credits ($100 + up to $100 more; Free plan up to 6 months). Running it 24/7 uses up credits. Terminate the instance after the demo. A public IPv4 address is also charged by AWS.",
"cleanup": [
"Terminate the EC2 instance",
"Delete the security group if not reused",
"Check EC2 > Volumes for leftover volumes"
],
"readme": "# status-app on EC2\n\n## What it does\nA Flask website-status service deployed on EC2 with gunicorn, systemd and nginx as a reverse proxy.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\n```bash\npip install -r requirements.txt -r requirements-dev.txt && pytest -q\nscp -r app.py requirements.txt deploy ec2-user@IP:~/status-app/\nssh ec2-user@IP 'cd status-app && sudo ./deploy/setup-ec2.sh'\n```\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n",
"interview": "I deployed a Flask service on EC2 in a production-style way. Gunicorn runs the app with two workers, systemd keeps it running and restarts it on failure, and nginx is the reverse proxy on port 80. The app listens only on localhost, so nginx is the only public entry point, and SSH is limited to my IP. I tested failure by killing gunicorn and watching systemd restart it, and I used journalctl and nginx logs to troubleshoot a 502.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"Tests pass locally",
"App opened at http://PUBLIC-IP",
"systemd restarted the app after I killed it",
"Port 8000 not reachable from outside",
"I read journalctl and nginx logs",
"Instance terminated after the demo",
"README with diagram pushed to GitHub"
]
},
{
"n": 5,
"t": "Dockerised app with Redis (Compose, multi-stage, health checks)",
"unlock": 133,
"level": "Intermediate+",
"objective": "Package status-app as a small, secure, production-style Docker image and run it with Redis using Docker Compose, with health checks, memory limits, a volume and no exposed database.",
"problem": "The EC2 setup in Project 4 took many manual steps. Containers make the app run the same everywhere and start in one command.",
"diagram": "docker compose up -d\n+------------------------- Docker (your laptop) --------------------------+\n|  network: default (created by Compose)                                  |\n|                                                                         |\n|  app (status-app:local)  :8000 <---- published to laptop :8000          |\n|   - gunicorn, user 10001 (non-root), mem 256m, HEALTHCHECK /health      |\n|   - REDIS_URL=redis://redis:6379/0  (service name = hostname)           |\n|          |                                                              |\n|          v                                                              |\n|  redis (redis:7-alpine)  NO published port, healthcheck: redis-cli ping |\n|   - volume redisdata:/data (data survives restarts)                     |\n+-------------------------------------------------------------------------+",
"tools": [
"Docker Engine (in WSL)",
"Docker Compose",
"Redis",
"Trivy (image scan)"
],
"prereq": [
"Days 113–132 (Docker)",
"Project 4 code (status-app)"
],
"steps": [
"cd ~/projects/status-app (same repo as Project 4)",
"Add Dockerfile, .dockerignore, compose.yaml and .env.example (code below).",
"Build and check the size: docker build -t status-app:local . && docker images status-app",
"Run alone first: docker run --rm -p 8000:8000 status-app:local, open http://localhost:8000, then Ctrl+C",
"Run the stack: docker compose up -d && docker compose ps (wait until both are healthy)",
"Open http://localhost:8000 a few times: total_checks increases (stored in Redis).",
"Prove the volume works: docker compose down (without -v), then up -d again: total_checks continues from the old number.",
"Prove Redis is private: Test-NetConnection localhost -Port 6379 (from Windows) should fail.",
"Check the user: docker compose exec app id must show uid=10001 (not root).",
"Scan: docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image status-app:local",
"Watch resources: docker stats (app should stay well under 256 MB)."
],
"files": [
[
"Dockerfile",
"Multi-stage build: stage 1 installs packages, stage 2 copies only the results, so build tools are not in the final image. Runs as numeric user 10001 (Kubernetes can verify it's non-root). HEALTHCHECK uses Python's urllib, so no extra tools like curl are needed.",
"# ---- Stage 1: install dependencies ----\nFROM python:3.12-slim AS build\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir --prefix=/install -r requirements.txt\n\n# ---- Stage 2: small runtime image ----\nFROM python:3.12-slim\nWORKDIR /app\nCOPY --from=build /install /usr/local\nCOPY app.py .\nRUN useradd --create-home --uid 10001 appuser\nUSER 10001\nEXPOSE 8000\nHEALTHCHECK --interval=30s --timeout=3s --retries=3 \\\n  CMD python -c \"import urllib.request; urllib.request.urlopen('http://localhost:8000/health', timeout=3)\" || exit 1\nCMD [\"gunicorn\", \"-b\", \"0.0.0.0:8000\", \"-w\", \"2\", \"app:app\"]"
],
[
".dockerignore",
"Keeps venv, git history, secrets and logs out of the image.",
"venv/\n__pycache__/\n*.pyc\n.git/\n.env\ntests/\n*.log"
],
[
"compose.yaml",
"Two services. depends_on with condition: service_healthy waits until Redis really answers. Redis has no ports: section, so it's only reachable inside the Compose network. Memory limits protect your laptop. The named volume keeps Redis data.",
"services:\n  app:\n    build: .\n    image: status-app:local\n    ports:\n      - \"8000:8000\"\n    environment:\n      SITES: ${SITES:-https://example.com,https://github.com}\n      REDIS_URL: redis://redis:6379/0\n    depends_on:\n      redis:\n        condition: service_healthy\n    restart: unless-stopped\n    mem_limit: 256m\n\n  redis:\n    image: redis:7-alpine\n    command: [\"redis-server\", \"--appendonly\", \"yes\"]\n    volumes:\n      - redisdata:/data\n    healthcheck:\n      test: [\"CMD\", \"redis-cli\", \"ping\"]\n      interval: 5s\n      timeout: 3s\n      retries: 5\n    restart: unless-stopped\n    mem_limit: 128m\n    # No \"ports:\" here: Redis is reachable only by the app, not from outside.\n\nvolumes:\n  redisdata:"
],
[
".env.example",
"Example settings. Copy to .env (which is git-ignored) to change the sites.",
"SITES=https://example.com,https://github.com"
]
],
"output": "$ docker compose ps\nNAME                 IMAGE              STATUS                    PORTS\nstatus-app-app-1     status-app:local   Up 20 seconds (healthy)   0.0.0.0:8000->8000/tcp\nstatus-app-redis-1   redis:7-alpine     Up 26 seconds (healthy)   6379/tcp\n$ curl -s localhost:8000 | head -c 120\n{\"results\":[{\"seconds\":0.25,\"site\":\"https://example.com\",\"status\":200,\"up\":true}, ... ,\"total_checks\":6}",
"testing": [
"docker compose ps shows both healthy",
"total_checks increases and survives docker compose down/up",
"Port 6379 not reachable from Windows",
"docker compose exec app id shows uid=10001",
"Trivy scan run and results noted in README"
],
"trouble": [
[
"App can't reach Redis (Connection refused to localhost)",
"Inside a container, localhost is the container itself. Use redis://redis:6379 (the service name)."
],
[
"Container shows (unhealthy)",
"docker inspect --format '{{json .State.Health}}' CONTAINER to read the health check output"
],
[
"Exited (137)",
"Out of memory: raise mem_limit a little or check docker stats"
],
[
"Port 8000 already in use",
"Stop the Project 4 local app or change to \"8001:8000\""
]
],
"security": [
"Non-root user (uid 10001)",
"Redis not published to the host",
"No secrets in the image or compose.yaml; .env is git-ignored",
"Small slim base image, scanned with Trivy",
"Memory limits set"
],
"cost": "₹0 on your laptop. Uses about 300–400 MB RAM while running; stop it with docker compose down.",
"cleanup": [
"docker compose down (keeps data) or docker compose down -v (also deletes the Redis volume)",
"docker image prune to remove old images"
],
"readme": "# status-app in Docker\n\n## What it does\nstatus-app packaged with a multi-stage Dockerfile and run with Redis via Docker Compose, with health checks, limits and a persistent volume.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\n```bash\ndocker compose up -d\ncurl localhost:8000\ndocker compose down\n```\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n",
"interview": "I containerised a Flask service with a multi-stage Dockerfile, so the final image has no build tools, runs as a non-root numeric user and has a health check. With Docker Compose I added Redis with a healthcheck-based depends_on, a named volume for persistence and no published port, so the database is private. I set memory limits, scanned the image with Trivy and solved the classic 'localhost inside a container' connection problem by using the service name.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"Image builds; size noted",
"Both services healthy",
"Data survives down/up",
"Redis not reachable from the host",
"Container runs as uid 10001",
"Trivy scan done",
"README with diagram pushed"
]
},
{
"n": 6,
"t": "CI/CD pipeline with GitHub Actions",
"unlock": 140,
"level": "Intermediate+",
"objective": "Make every push to main automatically test status-app and, only if the tests pass, build the Docker image and push it to GitHub Container Registry (GHCR) with two tags.",
"problem": "Manual builds are slow and risky: people forget to run tests or push the wrong version. A pipeline does it the same way every time.",
"diagram": "git push (main) / pull request\n        |\n        v\nGitHub Actions\n  job: test  (ubuntu-latest)\n    checkout -> setup Python 3.12 -> pip install -> pytest\n        |  only if tests pass AND it is a push (not a PR)\n        v\n  job: build-and-push  (permissions: packages: write)\n    login to ghcr.io with GITHUB_TOKEN -> docker build -> push\n        |\n        v\nghcr.io/USERNAME/status-app:latest   and   :<commit-sha>",
"tools": [
"GitHub Actions",
"GitHub Container Registry (GHCR)",
"Docker",
"pytest"
],
"prereq": [
"Days 134–139 (CI/CD, GitHub Actions)",
"Project 5 finished and pushed to GitHub"
],
"steps": [
"In your status-app repo: mkdir -p .github/workflows",
"Create .github/workflows/ci.yml (code below). Commit and push to main.",
"Open the repo on GitHub > Actions and watch both jobs. Click a job to read every step's log.",
"Find the image: your GitHub profile > Packages > status-app. Note the two tags.",
"Make the package public (Package settings > Change visibility) so servers can pull it without a login, or keep it private and log in on servers.",
"Break a test on purpose (change the expected status to 201 in test_health), push, and see the test job fail and the build job skipped. Fix and push again.",
"Open a pull request from a branch: only the test job runs (no image is pushed for PRs).",
"Add a status badge to the README: ![CI](https://github.com/USERNAME/status-app/actions/workflows/ci.yml/badge.svg)"
],
"files": [
[
".github/workflows/ci.yml",
"Two jobs. permissions are minimal by default (contents: read); only the build job gets packages: write. needs: test makes the build wait for passing tests. if: github.event_name == 'push' stops pull requests from pushing images. GITHUB_TOKEN is created automatically for each run, so no password is stored. Tagging with the commit SHA lets you deploy or roll back an exact version.",
"name: CI\n\non:\n  push:\n    branches: [main]\n  pull_request:\n\npermissions:\n  contents: read\n\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-python@v5\n        with:\n          python-version: \"3.12\"\n      - run: pip install -r requirements.txt -r requirements-dev.txt\n      - run: pytest -q\n\n  build-and-push:\n    needs: test\n    if: github.event_name == 'push'\n    runs-on: ubuntu-latest\n    permissions:\n      contents: read\n      packages: write\n    steps:\n      - uses: actions/checkout@v4\n      - uses: docker/login-action@v3\n        with:\n          registry: ghcr.io\n          username: ${{ github.actor }}\n          password: ${{ secrets.GITHUB_TOKEN }}\n      - uses: docker/build-push-action@v6\n        with:\n          context: .\n          push: true\n          tags: |\n            ghcr.io/${{ github.repository }}:latest\n            ghcr.io/${{ github.repository }}:${{ github.sha }}"
],
[
"requirements-dev.txt",
"Test-only packages, kept separate from runtime packages so the image stays small.",
"pytest>=8"
]
],
"output": "Actions > CI > run #12\n  ✓ test            25s\n  ✓ build-and-push  58s\nPackages > status-app\n  ghcr.io/techieirfanallabhakash-cmyk/status-app:latest\n  ghcr.io/techieirfanallabhakash-cmyk/status-app:3f9c2e1...",
"testing": [
"Green run on push to main",
"Broken test makes the pipeline red and skips build",
"PR runs tests only",
"docker pull ghcr.io/USERNAME/status-app:latest works"
],
"trouble": [
[
"denied: permission_denied: write_package",
"The job needs permissions: packages: write (already in the file). Also check repo Settings > Actions > General > Workflow permissions."
],
[
"repository name must be lowercase",
"GHCR needs a lowercase image name. Your username is lowercase; if not, set the tag manually in lowercase."
],
[
"Tests pass locally but fail in CI",
"CI starts from a clean machine: a missing package in requirements, or a test that needs the internet. Read the failing step log."
]
],
"security": [
"No passwords stored: GITHUB_TOKEN is temporary",
"Least-privilege permissions per job",
"PRs from forks can't push images",
"Images tagged with commit SHA for traceability"
],
"cost": "₹0: GitHub Actions minutes and GHCR storage are free for public repositories (check GitHub's current limits for private repos).",
"cleanup": [
"Delete old package versions in Packages if you want",
"Nothing paid to delete"
],
"readme": "# status-app CI/CD\n\n## What it does\nGitHub Actions pipeline: tests on every push and PR; on main, builds and pushes the image to GHCR tagged latest and with the commit SHA.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\nPush to main and watch the Actions tab.\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n\n![CI](https://github.com/USERNAME/status-app/actions/workflows/ci.yml/badge.svg)\n",
"interview": "I built a GitHub Actions pipeline with two jobs. The test job runs pytest on every push and pull request. The build job depends on the test job and runs only on pushes to main: it logs in to GitHub Container Registry with the automatic GITHUB_TOKEN, builds the image and pushes it with latest and the commit SHA tags. I used least-privilege permissions per job, and I proved the gate works by pushing a failing test and seeing the build skipped.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"Green pipeline on main",
"Failing test blocks the build (screenshot)",
"PR runs tests only",
"Image visible in GHCR with SHA tag",
"Badge in README",
"README with diagram pushed"
]
},
{
"n": 7,
"t": "Infrastructure as Code: Terraform + Ansible",
"unlock": 154,
"level": "Advanced",
"objective": "Create the EC2 server and security group with Terraform, configure it with Ansible (install Docker, run your GHCR image), check it works, and destroy everything with one command.",
"problem": "Clicking in the console is slow, error-prone and not repeatable. With code, anyone can rebuild the same environment in minutes and review changes in Git.",
"diagram": "Laptop (WSL)\n  terraform apply ----------------------------> AWS ap-south-1\n    (infra/*.tf)                                 +----------------------------------+\n                                                 | security group: 22 from my_ip,   |\n  terraform output public_ip                     |                 80 from anywhere |\n        |                                        | EC2 AL2023 t3.micro, gp3 8GB     |\n        v                                        |   encrypted disk, IMDSv2 only    |\n  make-inventory.sh -> inventory.ini             +----------------+-----------------+\n        |                                                         ^\n  ansible-playbook playbook.yml ---- SSH (22) --------------------+\n     install docker -> pull ghcr.io/.../status-app -> run on :80 -> check /health\n  terraform destroy  (removes everything)",
"tools": [
"Terraform",
"Ansible",
"AWS (EC2, security groups)",
"GHCR image from Project 6"
],
"prereq": [
"Days 142–153 (Terraform, Ansible)",
"Project 6 image is public in GHCR",
"An EC2 key pair named e.g. mykey, with the .pem in ~/.ssh/ (chmod 400)"
],
"steps": [
"In the status-app repo: mkdir infra ansible",
"Create infra/providers.tf, variables.tf, main.tf, outputs.tf, terraform.tfvars.example and infra/.gitignore (code below).",
"cp infra/terraform.tfvars.example infra/terraform.tfvars and fill in your public IP (/32) and key pair name.",
"cd infra && terraform init && terraform fmt && terraform validate",
"terraform plan: read it. It should create 2 resources (security group, instance).",
"terraform apply (type yes). Note public_ip and ssh_command outputs.",
"cd ../ansible, create make-inventory.sh and playbook.yml, then ./make-inventory.sh ~/.ssh/mykey.pem",
"Wait about 1 minute for the server to boot, then: ansible -i inventory.ini web -m ping",
"ansible-playbook -i inventory.ini playbook.yml -e image=ghcr.io/USERNAME/status-app:latest",
"Open http://PUBLIC-IP. Run the playbook again: most tasks show ok (not changed): idempotency.",
"Change something in Terraform (e.g. add a tag), run terraform plan and see it updates in place.",
"cd ../infra && terraform destroy (type yes). Check the EC2 console: nothing left."
],
"files": [
[
"infra/providers.tf",
"Pins Terraform and the AWS provider major version, and adds default tags to every resource (useful for finding and costing them).",
"terraform {\n  required_version = \">= 1.5\"\n  required_providers {\n    aws = {\n      source  = \"hashicorp/aws\"\n      version = \"~> 5.0\"\n    }\n  }\n}\n\nprovider \"aws\" {\n  region = var.region\n  default_tags {\n    tags = { Project = \"status-app\", ManagedBy = \"terraform\" }\n  }\n}"
],
[
"infra/variables.tf",
"Inputs. my_ip and key_name have no default, so you must set them on purpose.",
"variable \"region\" {\n  type    = string\n  default = \"ap-south-1\"\n}\n\nvariable \"my_ip\" {\n  description = \"Your public IP in CIDR form, e.g. 49.36.10.5/32 (SSH is allowed only from here)\"\n  type        = string\n}\n\nvariable \"key_name\" {\n  description = \"Name of an existing EC2 key pair in this region\"\n  type        = string\n}\n\nvariable \"instance_type\" {\n  type    = string\n  default = \"t3.micro\"\n}"
],
[
"infra/main.tf",
"Looks up the latest Amazon Linux 2023 AMI, creates a security group (SSH only from your IP), and an instance with an encrypted gp3 disk and IMDSv2 required (protects instance credentials).",
"data \"aws_ami\" \"al2023\" {\n  most_recent = true\n  owners      = [\"amazon\"]\n  filter {\n    name   = \"name\"\n    values = [\"al2023-ami-2023*-x86_64\"]\n  }\n}\n\nresource \"aws_security_group\" \"web\" {\n  name        = \"status-app-sg\"\n  description = \"status-app: SSH from my IP, HTTP from anywhere\"\n\n  ingress {\n    description = \"SSH only from my IP\"\n    from_port   = 22\n    to_port     = 22\n    protocol    = \"tcp\"\n    cidr_blocks = [var.my_ip]\n  }\n  ingress {\n    description = \"HTTP\"\n    from_port   = 80\n    to_port     = 80\n    protocol    = \"tcp\"\n    cidr_blocks = [\"0.0.0.0/0\"]\n  }\n  egress {\n    from_port   = 0\n    to_port     = 0\n    protocol    = \"-1\"\n    cidr_blocks = [\"0.0.0.0/0\"]\n  }\n}\n\nresource \"aws_instance\" \"web\" {\n  ami                    = data.aws_ami.al2023.id\n  instance_type          = var.instance_type\n  key_name               = var.key_name\n  vpc_security_group_ids = [aws_security_group.web.id]\n\n  root_block_device {\n    volume_size = 8\n    volume_type = \"gp3\"\n    encrypted   = true\n  }\n\n  metadata_options {\n    http_tokens = \"required\" # IMDSv2 only (security best practice)\n  }\n\n  tags = { Name = \"status-app\" }\n}"
],
[
"infra/outputs.tf",
"Prints the IP and a ready SSH command.",
"output \"public_ip\" {\n  value = aws_instance.web.public_ip\n}\n\noutput \"ssh_command\" {\n  value = \"ssh -i ~/.ssh/${var.key_name}.pem ec2-user@${aws_instance.web.public_ip}\"\n}"
],
[
"infra/.gitignore",
"State and tfvars never go to Git: state can contain sensitive data.",
".terraform/\n*.tfstate\n*.tfstate.*\nterraform.tfvars\n.terraform.lock.hcl.bak"
],
[
"ansible/make-inventory.sh",
"Reads the IP from Terraform output and writes the inventory, so the two tools connect without copy-paste.",
"#!/usr/bin/env bash\n# make-inventory.sh - build the Ansible inventory from Terraform output.\nset -euo pipefail\nIP=$(terraform -chdir=../infra output -raw public_ip)\nKEY=\"${1:-$HOME/.ssh/mykey.pem}\"\ncat > inventory.ini <<INV\n[web]\n$IP ansible_user=ec2-user ansible_ssh_private_key_file=$KEY\nINV\necho \"inventory.ini created for $IP\""
],
[
"ansible/playbook.yml",
"Installs Docker with the dnf module (correct for Amazon Linux; Ubuntu would use apt), starts it, pulls the image, recreates the container only when the image changed, and waits until /health answers.",
"# playbook.yml - install Docker on Amazon Linux 2023 and run status-app from GHCR.\n# Run: ansible-playbook -i inventory.ini playbook.yml -e image=ghcr.io/USERNAME/status-app:latest\n- name: Deploy status-app with Docker\n  hosts: web\n  become: true\n  vars:\n    image: \"ghcr.io/USERNAME/status-app:latest\"\n    sites: \"https://example.com,https://github.com\"\n\n  tasks:\n    - name: Install Docker (Amazon Linux uses dnf; on Ubuntu you would install docker.io with apt)\n      ansible.builtin.dnf:\n        name: docker\n        state: present\n\n    - name: Start and enable Docker\n      ansible.builtin.service:\n        name: docker\n        state: started\n        enabled: true\n\n    - name: Pull the image\n      ansible.builtin.command: docker pull {{ image }}\n      register: pull\n      changed_when: \"'Downloaded newer image' in pull.stdout\"\n\n    - name: Check if the container already runs with this image\n      ansible.builtin.command: docker inspect --format {{ '{{.Config.Image}}' }} status-app\n      register: current\n      failed_when: false\n      changed_when: false\n\n    - name: Remove old container if the image changed\n      ansible.builtin.command: docker rm -f status-app\n      when: current.rc == 0 and (current.stdout != image or pull.changed)\n\n    - name: Run status-app on port 80\n      ansible.builtin.command: >\n        docker run -d --name status-app --restart unless-stopped\n        -p 80:8000 -e SITES={{ sites }} --memory 256m {{ image }}\n      when: current.rc != 0 or current.stdout != image or pull.changed\n\n    - name: Wait until the app answers\n      ansible.builtin.uri:\n        url: http://localhost/health\n        status_code: 200\n      register: health\n      retries: 10\n      delay: 3\n      until: health.status == 200"
]
],
"output": "$ terraform apply\nPlan: 2 to add, 0 to change, 0 to destroy.\naws_security_group.web: Creation complete\naws_instance.web: Creation complete after 13s\nOutputs:\npublic_ip = \"13.233.10.20\"\nssh_command = \"ssh -i ~/.ssh/mykey.pem ec2-user@13.233.10.20\"\n$ ansible-playbook -i inventory.ini playbook.yml -e image=ghcr.io/USERNAME/status-app:latest\nPLAY RECAP\n13.233.10.20 : ok=7  changed=4  unreachable=0  failed=0",
"testing": [
"terraform validate passes",
"curl http://PUBLIC-IP/health returns ok",
"Second playbook run: changed=0 or close to 0",
"terraform destroy removes 2 resources"
],
"trouble": [
[
"UNREACHABLE in Ansible",
"The server is still booting, your IP changed (update my_ip and apply), or the key path is wrong."
],
[
"Error acquiring the state lock",
"Only if using remote state: confirm no one is running Terraform, then terraform force-unlock ID."
],
[
"InvalidKeyPair.NotFound",
"key_name must match a key pair that exists in ap-south-1."
],
[
"docker pull: unauthorized",
"The GHCR package is private. Make it public, or add a docker login task using a token stored in Ansible Vault."
]
],
"security": [
"SSH only from your IP (/32)",
"Encrypted root disk, IMDSv2 required",
"State and tfvars git-ignored",
"No AWS keys on the server",
"Destroy after the demo"
],
"cost": "Same as Project 4 (a t3.micro plus a public IPv4 while running). Run apply, test, record screenshots, and destroy in the same session.",
"cleanup": [
"terraform destroy",
"Check EC2 console > Instances, Security Groups, Volumes"
],
"readme": "# status-app infrastructure as code\n\n## What it does\nTerraform creates the EC2 server and security group; Ansible installs Docker and runs the status-app image from GHCR.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\n```bash\ncd infra && terraform init && terraform apply\ncd ../ansible && ./make-inventory.sh ~/.ssh/mykey.pem\nansible-playbook -i inventory.ini playbook.yml -e image=ghcr.io/USER/status-app:latest\ncd ../infra && terraform destroy\n```\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n",
"interview": "I automated the whole environment. Terraform creates a security group that allows SSH only from my IP and an EC2 instance with an encrypted disk and IMDSv2 required, using a data source to always get the latest Amazon Linux AMI. A script turns Terraform output into an Ansible inventory, and an idempotent playbook installs Docker, pulls my image from GHCR and runs it, then checks the health endpoint. Everything is destroyed with one command, so the cost stays near zero and the environment is fully repeatable.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"terraform plan read and understood",
"App reachable after the playbook",
"Second playbook run is idempotent",
"terraform destroy left nothing behind",
"State/tfvars not in Git",
"README with diagram pushed"
]
},
{
"n": 8,
"t": "Complete platform: Kubernetes + Prometheus + Grafana",
"unlock": 175,
"level": "Advanced",
"objective": "Run status-app on a local Kubernetes cluster (kind) with ConfigMap, probes, resource limits and 2 replicas; monitor it with Prometheus and Grafana; do a rolling update and a rollback; and write a runbook.",
"problem": "Real platforms run many copies of an app, update without downtime, restart broken pods automatically and alert when something is wrong. This project shows you can do all of that.",
"diagram": "kind cluster \"platform\" (runs inside Docker on your laptop)\n+--------------------------------------------------------------------+\n| namespace default                                                  |\n|  ConfigMap status-app-config (SITES)                               |\n|  Deployment status-app (2 replicas, probes, limits, uid 10001)     |\n|     pod --- pod        <-- annotations: prometheus.io/scrape=true  |\n|       ^                                                            |\n|  Service status-app :80 -> 8000                                    |\n|                                                                    |\n| namespace monitoring                                               |\n|  Prometheus (Helm) --scrapes /metrics--> pods                      |\n|  Grafana (Helm) --queries--> Prometheus                            |\n+--------------------------------------------------------------------+\nkubectl port-forward: localhost:8080 -> app, :9090 -> Prometheus, :3000 -> Grafana",
"tools": [
"kind",
"kubectl",
"Helm",
"Prometheus",
"Grafana",
"Docker"
],
"prereq": [
"Days 155–174 (Kubernetes, Helm, monitoring)",
"Project 5 image builds locally",
"At least 4 GB of free RAM while running (your 16 GB laptop is fine; close other heavy apps)"
],
"steps": [
"Create the cluster: kind create cluster --name platform && kubectl get nodes",
"Build and load the image: docker build -t status-app:1.0 . && kind load docker-image status-app:1.0 --name platform",
"Create k8s/configmap.yaml, deployment.yaml, service.yaml (code below) and apply: kubectl apply -f k8s/configmap.yaml -f k8s/deployment.yaml -f k8s/service.yaml",
"kubectl get pods -w until both are Running and READY 1/1. Then kubectl port-forward svc/status-app 8080:80 and open http://localhost:8080",
"Self-healing: kubectl delete pod <one-pod> and watch a new one appear.",
"Install Prometheus: helm repo add prometheus-community https://prometheus-community.github.io/helm-charts && helm repo update && helm install prometheus prometheus-community/prometheus -n monitoring --create-namespace -f k8s/prometheus-values.yaml",
"kubectl -n monitoring port-forward svc/prometheus-server 9090:80, open http://localhost:9090 and query: status_checks_total, then rate(status_checks_total[5m])",
"Install Grafana: helm repo add grafana https://grafana.github.io/helm-charts && helm install grafana grafana/grafana -n monitoring --set resources.limits.memory=256Mi",
"Get the admin password: kubectl -n monitoring get secret grafana -o jsonpath='{.data.admin-password}' | base64 -d ; then port-forward svc/grafana 3000:80, log in, add data source Prometheus URL http://prometheus-server.monitoring.svc.cluster.local, and build a panel for rate(status_checks_total[5m]) by site and result.",
"Rolling update: change something visible (e.g. a SITES value in the ConfigMap, then kubectl rollout restart deployment/status-app), or build status-app:1.1, kind load it, and kubectl set image deployment/status-app status-app=status-app:1.1. Watch kubectl rollout status.",
"Rollback drill: kubectl set image deployment/status-app status-app=status-app:doesnotexist, see ImagePullBackOff, then kubectl rollout undo deployment/status-app.",
"Write RUNBOOK.md: what to do when the app is down, pods crash, or a site shows down in Grafana.",
"Clean up: kind delete cluster --name platform"
],
"files": [
[
"k8s/configmap.yaml",
"Settings outside the image.",
"apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: status-app-config\ndata:\n  SITES: \"https://example.com,https://github.com\""
],
[
"k8s/deployment.yaml",
"2 replicas; runAsNonRoot with uid 10001 (matches the Dockerfile); requests help scheduling; a memory limit protects the node; readinessProbe keeps traffic away until ready; livenessProbe restarts a stuck container; annotations tell Prometheus to scrape /metrics. imagePullPolicy IfNotPresent uses the image loaded into kind.",
"apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: status-app\n  labels:\n    app: status-app\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: status-app\n  template:\n    metadata:\n      labels:\n        app: status-app\n      annotations:\n        prometheus.io/scrape: \"true\"\n        prometheus.io/port: \"8000\"\n        prometheus.io/path: \"/metrics\"\n    spec:\n      securityContext:\n        runAsNonRoot: true\n        runAsUser: 10001\n      containers:\n        - name: status-app\n          image: status-app:1.0\n          imagePullPolicy: IfNotPresent\n          ports:\n            - containerPort: 8000\n          env:\n            - name: SITES\n              valueFrom:\n                configMapKeyRef:\n                  name: status-app-config\n                  key: SITES\n          resources:\n            requests:\n              cpu: 50m\n              memory: 64Mi\n            limits:\n              memory: 256Mi\n          readinessProbe:\n            httpGet:\n              path: /health\n              port: 8000\n            initialDelaySeconds: 3\n            periodSeconds: 5\n          livenessProbe:\n            httpGet:\n              path: /health\n              port: 8000\n            initialDelaySeconds: 10\n            periodSeconds: 10"
],
[
"k8s/service.yaml",
"Stable address and load balancing across the pods.",
"apiVersion: v1\nkind: Service\nmetadata:\n  name: status-app\nspec:\n  selector:\n    app: status-app\n  ports:\n    - port: 80\n      targetPort: 8000"
],
[
"k8s/prometheus-values.yaml",
"Small Helm settings for a laptop: no Alertmanager, no persistent volume, memory limits.",
"# Small settings for the prometheus-community/prometheus Helm chart on a laptop.\nalertmanager:\n  enabled: false\nprometheus-pushgateway:\n  enabled: false\nserver:\n  persistentVolume:\n    enabled: false\n  resources:\n    requests:\n      memory: 256Mi\n    limits:\n      memory: 512Mi"
],
[
"k8s/alert-rules.yaml",
"Example alert rule: fire when any site check is 'down' for 5 minutes. Merge it into prometheus-values.yaml and helm upgrade to use it.",
"# Add under serverFiles in prometheus-values.yaml if you want an alert rule example.\nserverFiles:\n  alerting_rules.yml:\n    groups:\n      - name: status-app\n        rules:\n          - alert: SiteDown\n            expr: increase(status_checks_total{result=\"down\"}[5m]) > 0\n            for: 5m\n            labels:\n              severity: warning\n            annotations:\n              summary: \"A monitored site is down\""
]
],
"output": "$ kubectl get pods\nNAME                          READY   STATUS    RESTARTS   AGE\nstatus-app-6d8f7c9b8d-2xk4p   1/1     Running   0          40s\nstatus-app-6d8f7c9b8d-9vq7m   1/1     Running   0          40s\n$ kubectl rollout undo deployment/status-app\ndeployment.apps/status-app rolled back\nPrometheus query status_checks_total{result=\"up\"} shows one line per site.",
"testing": [
"Both pods READY 1/1",
"Deleted pod is replaced automatically",
"Prometheus shows status_checks_total",
"Grafana panel shows rate by site",
"Bad image -> ImagePullBackOff -> rollout undo fixes it",
"RUNBOOK.md written"
],
"trouble": [
[
"ErrImagePull / ImagePullBackOff for status-app:1.0",
"You forgot kind load docker-image status-app:1.0 --name platform, or the tag is different."
],
[
"CreateContainerConfigError: container has runAsNonRoot and image has non-numeric user",
"The Dockerfile must use USER 10001 (numeric), as in Project 5."
],
[
"Pods Pending",
"Not enough memory on the kind node: close apps or lower requests; kubectl describe pod shows the reason."
],
[
"Prometheus shows no status_app data",
"Check pod annotations and that /metrics works: kubectl port-forward pod/NAME 8000:8000 then curl localhost:8000/metrics"
]
],
"security": [
"Containers run as non-root (uid 10001)",
"Resource limits set",
"Grafana admin password read from a Secret, not hard-coded",
"Nothing exposed outside your laptop (port-forward only)"
],
"cost": "₹0: everything runs locally in kind. It uses roughly 2–4 GB RAM; delete the cluster when done. (A cloud EKS version would cost money per hour, so it's not required.)",
"cleanup": [
"kind delete cluster --name platform",
"docker image prune"
],
"readme": "# status-app platform on Kubernetes\n\n## What it does\nstatus-app on a kind Kubernetes cluster with probes, limits and 2 replicas, monitored by Prometheus and Grafana, with a rollout/rollback drill and a runbook.\n\n## Architecture\n(add your diagram image here: docs/architecture.png)\n\n## How to run\n```bash\nkind create cluster --name platform\ndocker build -t status-app:1.0 . && kind load docker-image status-app:1.0 --name platform\nkubectl apply -f k8s/configmap.yaml -f k8s/deployment.yaml -f k8s/service.yaml\n```\n\n## Example output\n(paste real output from your machine)\n\n## Security\n- (list what you did, e.g. no secrets in Git, least-privilege access)\n\n## Cost and cleanup\n- (what it costs and how you deleted resources)\n\n## What I learned\n- (3 honest points, including one problem you solved)\n\nSee RUNBOOK.md for incident steps.\n",
"interview": "This is my end-to-end project. The same status-app is tested and built by GitHub Actions, provisioned with Terraform and Ansible on EC2, and here runs on Kubernetes with two replicas, readiness and liveness probes, resource limits and a non-root security context. Prometheus scrapes the app's /metrics endpoint through pod annotations and Grafana shows check rates per site. I practised a rolling update, broke a deployment on purpose with a bad image, diagnosed ImagePullBackOff and rolled back, and wrote a runbook for on-call.",
"rubric": [
[
"It works",
30,
"Every step runs; the expected output appears; you can demo it live"
],
[
"Code quality",
15,
"Clear names, comments for the 'why', no copy-paste mess, scripts fail safely"
],
[
"Security",
15,
"Every item in the security checklist is done; no secrets in Git"
],
[
"README and diagram",
20,
"Someone else can run it from your README alone; diagram is correct"
],
[
"Testing and troubleshooting",
10,
"You ran the tests and can explain 2 problems you fixed"
],
[
"Cost and cleanup",
10,
"Costs explained; all paid resources deleted after the demo"
]
],
"checklist": [
"Pods running with probes and limits",
"Self-healing shown",
"Prometheus query works",
"Grafana dashboard screenshot",
"Rolling update done",
"Rollback drill done",
"RUNBOOK.md written",
"Cluster deleted after the demo",
"README with diagram pushed"
]
}
];
