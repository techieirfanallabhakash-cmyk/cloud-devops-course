/* Laptop setup checklist (Windows 11, 16 GB RAM, ₹0) + cost notes + free labs. */
CDJ.setup = [
  { title: "1. Windows checks", note: "Do these first. They take about 10 minutes.", items: [
    { id: "virt", t: "Virtualization is enabled", required: true, how: "Open Task Manager (Ctrl+Shift+Esc) → Performance → CPU. Bottom right must say **Virtualization: Enabled**. If disabled, restart into BIOS/UEFI and enable Intel VT-x.", cmd: ["systeminfo | findstr /i \"Virtualization Hyper-V\"", "run in Command Prompt | findstr = search the output", "Virtualization Enabled In Firmware: Yes"] },
    { id: "winupdate", t: "Windows is up to date and has 30 GB+ free disk", required: true, how: "Settings → Windows Update → install updates and restart. Check free space in File Explorer → This PC (Docker images and clusters need space)." },
    { id: "terminal", t: "Windows Terminal installed", required: true, how: "Usually preinstalled on Windows 11. Otherwise install **Windows Terminal** from the Microsoft Store (free)." } ] },
  { title: "2. Linux on Windows (WSL2 + Ubuntu)", note: "Your main lab environment for the whole course.", items: [
    { id: "wsl", t: "WSL2 and Ubuntu installed", required: true, how: "Open **PowerShell as Administrator** and run the command. Restart when asked. Ubuntu opens and asks you to create a Linux username and password (the password doesn't show while typing — that's normal).", cmd: ["wsl --install -d Ubuntu", "wsl --install = install WSL2 | -d Ubuntu = with the Ubuntu distribution", "Installing: Ubuntu ... The requested operation is successful."] },
    { id: "wslv2", t: "Ubuntu runs on WSL version 2", required: true, how: "In PowerShell, check the VERSION column shows 2. If it shows 1, run `wsl --set-version Ubuntu 2`.", cmd: ["wsl -l -v", "-l = list | -v = show state and version", "  NAME     STATE    VERSION\n* Ubuntu   Running  2"] },
    { id: "aptup", t: "Ubuntu packages updated", required: true, how: "Open Ubuntu from Windows Terminal and update.", cmd: ["sudo apt update && sudo apt upgrade -y", "update the package list, then install upgrades without asking", ""] },
    { id: "systemd", t: "systemd is enabled in WSL", required: false, how: "Needed from Day 16 (services) and for Docker. New Ubuntu installs usually have it. Check `/etc/wsl.conf` contains `[boot]` and `systemd=true`; if you add it, run `wsl --shutdown` in PowerShell and reopen Ubuntu.", cmd: ["ps -p 1 -o comm=", "shows the first process; it should be systemd", "systemd"] },
    { id: "wslmem", t: "WSL memory limit set (recommended)", required: false, how: "To keep Windows responsive with 16 GB RAM, create `C:\\Users\\<you>\\.wslconfig` with:\n`[wsl2]`\n`memory=8GB`\n`processors=4`\nThen run `wsl --shutdown`." } ] },
  { title: "3. Core developer tools", note: "All free.", items: [
    { id: "basics", t: "Basic Linux tools installed", required: true, how: "Install common tools used in the first lessons.", cmd: ["sudo apt install -y git curl wget unzip tree htop dnsutils net-tools python3 python3-pip python3-venv", "install Git, download tools, unzip, tree view, process viewer, DNS tools, network tools and Python", ""] },
    { id: "gitcfg", t: "Git configured with your name and email", required: true, how: "Use the same email as your GitHub account.", cmd: ["git config --global user.name \"Your Name\" && git config --global user.email \"you@example.com\" && git config --global init.defaultBranch main", "set identity for commits | init.defaultBranch main = new repos start on 'main'", ""] },
    { id: "vscode", t: "VS Code with the WSL extension", required: true, how: "Install VS Code on Windows from code.visualstudio.com (free). Install the **WSL** extension. In Ubuntu, run `code .` in your home folder — VS Code opens connected to Linux.", cmd: ["code --version", "check VS Code is reachable from Ubuntu", "1.xx.x"] },
    { id: "github", t: "GitHub account created", required: true, how: "Sign up at github.com (free). Turn on two-factor authentication in Settings → Password and authentication." },
    { id: "sshkey", t: "SSH key added to GitHub", required: false, how: "Needed from Day 27. Create a key, copy the public key, add it in GitHub → Settings → SSH and GPG keys.", cmd: ["ssh-keygen -t ed25519 -C \"you@example.com\" && cat ~/.ssh/id_ed25519.pub", "create a key pair (press Enter for defaults; you may set a passphrase) | cat = show the PUBLIC key to copy", "ssh-ed25519 AAAAC3Nz... you@example.com"] } ] },
  { title: "4. Tools needed later (install when the lesson asks)", note: "You don't need these for Day 1. Each lesson explains the installation.", items: [
    { id: "docker", t: "Docker Engine in Ubuntu (Day 61)", required: false, how: "`sudo apt install -y docker.io docker-compose-v2` then `sudo usermod -aG docker $USER` and restart WSL. (Docker Desktop is an alternative; check its licence terms for your situation.)", cmd: ["docker run hello-world", "test Docker", "Hello from Docker!"] },
    { id: "awscli", t: "AWS CLI v2 (Day 43)", required: false, how: "Install from the official AWS instructions. No AWS account is needed to install it or read its help." },
    { id: "terraform", t: "Terraform (Day 74)", required: false, how: "Install from HashiCorp's official apt repository (developer.hashicorp.com → Install Terraform → Linux/Ubuntu)." },
    { id: "ansible", t: "Ansible (Day 78)", required: false, how: "`sudo apt install -y ansible`." },
    { id: "k8s", t: "kubectl, kind and Helm (Days 82–89)", required: false, how: "Install kubectl from the Kubernetes docs, kind from kind.sigs.k8s.io, Helm from helm.sh. A kind cluster needs about 1–2 GB RAM." } ] }
];

CDJ.awsCostNote = `
<ul>
<li>New AWS customers can sign up for a <b>Free plan</b> that includes credits (AWS currently advertises up to US$200) for up to 6 months; the Free plan ends after 6 months or when credits run out. <b>A payment card is still required at sign-up.</b> Check the current terms at aws.amazon.com/free before signing up.</li>
<li>This course never <i>requires</i> an AWS account. AWS lessons are marked <span class="chip warn">Simulation</span>: you read, write and predict the commands and JSON, and design on paper. AWS Skill Builder also has free digital courses.</li>
<li>If you choose to use your own account: enable MFA on the root user, create a <b>budget alert</b> first, use Region ap-south-1, tag lab resources, and delete everything after each lab.</li>
<li>Common surprise charges: NAT Gateways, load balancers, running EC2/RDS, unattached EBS volumes, unused Elastic IPs, CloudWatch log storage, data transfer.</li>
<li>LocalStack (an AWS emulator) now needs a free account and auth token since March 2026, so it is not used as a required tool here.</li>
</ul>`;

CDJ.freeLabs = [
  "**Your own laptop**: Ubuntu on WSL2, Docker, kind, Terraform, Ansible — the main lab for this course.",
  "**AWS Skill Builder** (skillbuilder.aws): free digital training such as Cloud Practitioner Essentials.",
  "**Kubernetes tutorials** (kubernetes.io/docs/tutorials): official interactive-style tutorials.",
  "**Killercoda** (killercoda.com): browser-based Linux and Kubernetes scenarios — check its current free-tier limits.",
  "**GitHub Actions**: free minutes for public repositories (check current limits for private repos).",
  "**draw.io / diagrams.net**: free architecture diagrams in the browser.",
  "**Practice terminal** in this website: a clearly labelled simulation for typing basic commands."
];
