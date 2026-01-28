# DigitalOcean Deployment Guide for VulnScan

A complete beginner-friendly guide to deploy VulnScan on DigitalOcean.

**Total Time:** ~45-60 minutes  
**Cost:** $12-24/month  
**Difficulty:** Beginner-friendly (just copy-paste the commands!)

---

## What You'll End Up With

```
┌─────────────────────────────────────────────────────────┐
│                   YOUR DIGITALOCEAN SERVER               │
│                                                         │
│   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│   │  Frontend   │  │   API       │  │  Database   │   │
│   │  (React)    │  │  (FastAPI)  │  │ (PostgreSQL)│   │
│   │  Port 3000  │  │  Port 8000  │  │  Port 5432  │   │
│   └─────────────┘  └─────────────┘  └─────────────┘   │
│                                                         │
│   Accessible at: http://YOUR_IP_ADDRESS:3000           │
└─────────────────────────────────────────────────────────┘
```

---

## Step 1: Create a DigitalOcean Account

### 1.1 Sign Up

1. Go to **[digitalocean.com](https://www.digitalocean.com)**
2. Click **"Sign Up"** (top right corner)
3. Choose how to sign up:
   - Email + Password
   - Google account
   - GitHub account (recommended if you have one)

### 1.2 Add Payment Method

1. You'll be asked to add a credit card or PayPal
2. Don't worry - you won't be charged until you create resources
3. **Tip:** Search Google for "DigitalOcean promo code" - new accounts often get $100-200 free credit!

### 1.3 Verify Your Email

Check your inbox and click the verification link if prompted.

---

## Step 2: Create Your Server (Droplet)

A "Droplet" is DigitalOcean's name for a virtual server.

### 2.1 Go to Create Droplet

1. Log into your DigitalOcean dashboard
2. Click the green **"Create"** button (top right)
3. Select **"Droplets"**

### 2.2 Choose an Operating System

1. Click the **"Marketplace"** tab
2. Search for **"Docker"**
3. Click on **"Docker on Ubuntu 22.04"**

   > ✅ This gives us Ubuntu Linux with Docker already installed!

### 2.3 Choose a Plan

1. Select **"Basic"** (Shared CPU)
2. Select **"Regular"** under CPU options
3. Choose your size:

```
┌──────────────────────────────────────────────────────────┐
│ RECOMMENDED SIZES                                        │
├──────────┬────────┬─────────┬───────────────────────────┤
│  $12/mo  │  2 GB  │ 1 CPU   │ Good for testing         │
│  $24/mo  │  4 GB  │ 2 CPUs  │ ✅ RECOMMENDED for real use│
│  $48/mo  │  8 GB  │ 4 CPUs  │ Heavy scanning           │
└──────────┴────────┴─────────┴───────────────────────────┘
```

**Pick $24/month** - it's the sweet spot. You can resize later if needed.

### 2.4 Choose a Datacenter

Pick the region **closest to you**:
- 🇺🇸 **New York** (NYC1, NYC3) - US East
- 🇺🇸 **San Francisco** (SFO3) - US West  
- 🇬🇧 **London** (LON1) - UK
- 🇩🇪 **Frankfurt** (FRA1) - Europe
- 🇸🇬 **Singapore** (SGP1) - Asia

### 2.5 Choose How to Log In

#### Option A: Password (Easier for Beginners) ✅

1. Select **"Password"**
2. Create a strong password
3. **Write it down somewhere safe!**

#### Option B: SSH Key (More Secure)

1. On your computer, open Terminal (Mac/Linux) or PowerShell (Windows)
2. Run:
   ```bash
   cat ~/.ssh/id_rsa.pub
   ```
3. If you see a long string starting with `ssh-rsa`, copy it
4. If you get "No such file", run:
   ```bash
   ssh-keygen -t rsa
   ```
   Press Enter for all prompts, then run the cat command again
5. Click "New SSH Key" in DigitalOcean
6. Paste your key and give it a name

### 2.6 Choose a Hostname

1. Under "Hostname", enter: `vulnscan-server`
2. Leave everything else as default

### 2.7 Create the Droplet

1. Click **"Create Droplet"**
2. Wait 30-60 seconds for it to be created
3. You'll see your new server with an **IP address** like `167.99.123.45`

📝 **COPY THIS IP ADDRESS!** You'll need it for the next steps.

---

## Step 3: Connect to Your Server

### On Mac or Linux:

1. Open **Terminal**
2. Type this command (replace with your IP):
   ```bash
   ssh root@167.99.123.45
   ```
3. If asked "Are you sure you want to continue connecting?", type `yes`
4. Enter your password when prompted

### On Windows 10/11:

1. Open **PowerShell** (search for it in Start menu)
2. Type this command (replace with your IP):
   ```bash
   ssh root@167.99.123.45
   ```
3. If asked about fingerprint, type `yes`
4. Enter your password when prompted

### On Windows (Older versions):

1. Download **PuTTY** from [putty.org](https://putty.org)
2. Open PuTTY
3. In "Host Name", enter your IP address
4. Click "Open"
5. Log in as `root` with your password

### Success!

You should see something like:
```
Welcome to Ubuntu 22.04...
root@vulnscan-server:~#
```

🎉 **You're now connected to your server!**

---

## Step 4: Install Required Software

Copy and paste these commands **one at a time**.

### 4.1 Update the System

```bash
apt update && apt upgrade -y
```

Wait for it to finish (1-2 minutes).

### 4.2 Verify Docker is Installed

```bash
docker --version
```

You should see something like `Docker version 24.0.7`. If not:

```bash
apt install -y docker.io docker-compose
systemctl start docker
systemctl enable docker
```

### 4.3 Install Additional Tools

```bash
apt install -y git nano
```

---

## Step 5: Download the Application

### 5.1 Create a Directory

```bash
mkdir -p /opt/vulnscan
cd /opt/vulnscan
```

### 5.2 Download the Code

**If you have the code on GitHub:**
```bash
git clone https://github.com/YOUR_USERNAME/vulnscan.git .
```

**If you need to upload from your computer:**

On your **local computer**, run:
```bash
scp -r /path/to/vulnscan/* root@YOUR_IP:/opt/vulnscan/
```

### 5.3 Verify Files are There

```bash
ls -la
```

You should see files like `docker-compose.yml`, `requirements.txt`, etc.

---

## Step 6: Configure the Application

### 6.1 Create Environment File

```bash
nano .env
```

This opens a text editor. Paste the following:

```env
# ============================================
# VULNSCAN CONFIGURATION
# ============================================

# Database Configuration
POSTGRES_USER=vulnscan
POSTGRES_PASSWORD=MySecurePassword123!
POSTGRES_DB=vulnscan
DATABASE_URL=postgresql://vulnscan:MySecurePassword123!@postgres:5432/vulnscan

# Redis Configuration
REDIS_URL=redis://redis:6379/0

# Security Settings
# IMPORTANT: Change this to a random string!
SECRET_KEY=change-this-to-something-random-and-long

# Application Settings
DEBUG=false

# NVD API Key (Optional - Get free at https://nvd.nist.gov/developers/request-an-api-key)
NVD_API_KEY=
```

### 6.2 Generate a Secure Secret Key

**IMPORTANT!** Replace `change-this-to-something-random-and-long` with a real random key.

Run this command to generate one:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

Copy the output (something like `Hk7xB2_dF9gH3jK5mN7pQ9rS1tU3vW5xY7zA9bC1dE3f`)

In the nano editor:
1. Find `SECRET_KEY=change-this-to-something-random-and-long`
2. Replace the text after `=` with your generated key

### 6.3 Change the Database Password

Replace `MySecurePassword123!` with your own password in **both places**:
- `POSTGRES_PASSWORD=YourNewPassword`
- `DATABASE_URL=postgresql://vulnscan:YourNewPassword@postgres...`

### 6.4 Save the File

1. Press `Ctrl + X`
2. Press `Y` to confirm
3. Press `Enter` to save

---

## Step 7: Start the Application

### 7.1 Build and Start Everything

```bash
docker-compose up -d --build
```

This will:
- Download required Docker images
- Build your application
- Start all services

**First time takes 5-10 minutes.** Grab a coffee! ☕

### 7.2 Check Everything is Running

```bash
docker-compose ps
```

You should see all services as "Up":

```
NAME                STATUS
vulnscan-api        Up
vulnscan-db         Up
vulnscan-redis      Up
vulnscan-frontend   Up
```

### 7.3 Run Database Migrations

```bash
docker-compose exec api alembic upgrade head
```

### 7.4 Open the Firewall

```bash
ufw allow 22    # SSH
ufw allow 80    # HTTP
ufw allow 443   # HTTPS
ufw allow 3000  # Frontend
ufw allow 8000  # API
ufw --force enable
```

### 7.5 Test It!

Open your web browser and go to:

```
http://YOUR_IP_ADDRESS:3000
```

Replace `YOUR_IP_ADDRESS` with your actual IP (e.g., `http://167.99.123.45:3000`)

🎉 **You should see the VulnScan login page!**

### 7.6 Log In

```
Email:    admin@vulnscan.local
Password: changeme123
```

⚠️ **IMPORTANT:** Change this password immediately after logging in!

---

## Step 8: Set Up a Domain (Optional)

Skip this step if you're okay using the IP address.

### 8.1 Buy a Domain

Recommended registrars:
- [Namecheap](https://namecheap.com) - ~$10/year
- [Google Domains](https://domains.google) - ~$12/year
- [Cloudflare](https://cloudflare.com) - At-cost pricing

### 8.2 Add DNS Record

In your domain registrar's DNS settings:

1. Click **"Add Record"** or **"Add DNS Record"**
2. Set:
   - **Type:** A
   - **Name:** @ (or leave blank)
   - **Value:** Your server's IP address
   - **TTL:** 3600 (or Auto)
3. Save

### 8.3 Wait for DNS

DNS changes take 5-30 minutes to propagate. Test with:

```bash
ping yourdomain.com
```

---

## Step 9: Enable HTTPS/SSL (Optional but Recommended)

Only do this after setting up a domain.

### 9.1 Install Certbot

```bash
apt install -y nginx certbot python3-certbot-nginx
```

### 9.2 Create Nginx Config

```bash
nano /etc/nginx/sites-available/vulnscan
```

Paste this (replace `yourdomain.com` with your actual domain):

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

Save with `Ctrl+X`, `Y`, `Enter`.

### 9.3 Enable the Site

```bash
ln -s /etc/nginx/sites-available/vulnscan /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

### 9.4 Get SSL Certificate

```bash
certbot --nginx -d yourdomain.com
```

Follow the prompts. When asked about redirecting HTTP to HTTPS, choose **Yes**.

### 9.5 Test HTTPS

Go to `https://yourdomain.com` - you should see a lock icon! 🔒

---

## Step 10: Keeping Everything Running

### Make Services Start on Boot

Docker is already set to start on boot. Just make sure containers restart automatically:

```bash
cd /opt/vulnscan
docker-compose down
docker-compose up -d
```

The `restart: always` in docker-compose.yml handles automatic restarts.

---

## Step 11: Maintenance & Updates

### View Logs

```bash
cd /opt/vulnscan
docker-compose logs -f
```

Press `Ctrl+C` to stop watching logs.

### Restart Services

```bash
cd /opt/vulnscan
docker-compose restart
```

### Update the Application

```bash
cd /opt/vulnscan
git pull                           # Get latest code
docker-compose down                # Stop everything
docker-compose up -d --build       # Rebuild and start
docker-compose exec api alembic upgrade head  # Run migrations
```

### Backup Database

```bash
cd /opt/vulnscan
docker-compose exec postgres pg_dump -U vulnscan vulnscan > backup.sql
```

### Restore Database

```bash
cat backup.sql | docker-compose exec -T postgres psql -U vulnscan vulnscan
```

---

## Troubleshooting

### "Connection refused" Error

```bash
# Check if containers are running
docker-compose ps

# Check logs for errors
docker-compose logs api
```

### Can't Connect to Server

1. Make sure you're using the right IP
2. Check firewall: `ufw status`
3. Try the DigitalOcean web console (in the dashboard, click your droplet → "Access" → "Launch Droplet Console")

### Out of Memory

```bash
# Check memory
free -m

# Add swap space (virtual memory)
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

### Container Keeps Restarting

```bash
# Check what's wrong
docker-compose logs api --tail=50
```

Common causes:
- Database not ready (wait a minute, try again)
- Wrong password in .env file
- Typo in configuration

---

## Quick Reference

```
┌─────────────────────────────────────────────────────────┐
│              VULNSCAN QUICK COMMANDS                    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Connect:     ssh root@YOUR_IP                          │
│  Go to app:   cd /opt/vulnscan                          │
│                                                         │
│  Start:       docker-compose up -d                      │
│  Stop:        docker-compose down                       │
│  Restart:     docker-compose restart                    │
│  Logs:        docker-compose logs -f                    │
│  Status:      docker-compose ps                         │
│                                                         │
│  Update:      git pull && docker-compose up -d --build  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  URLs:                                                  │
│    App:       http://YOUR_IP:3000                       │
│    API:       http://YOUR_IP:8000                       │
│    API Docs:  http://YOUR_IP:8000/docs                  │
├─────────────────────────────────────────────────────────┤
│  Default Login:                                         │
│    Email:     admin@vulnscan.local                      │
│    Password:  changeme123  ⚠️ CHANGE THIS!              │
└─────────────────────────────────────────────────────────┘
```

---

## Security Checklist

Before going live:

- [ ] Changed default admin password
- [ ] Set a random SECRET_KEY
- [ ] Set a strong database password
- [ ] Enabled firewall (ufw)
- [ ] Set up HTTPS (if using a domain)
- [ ] Keep system updated: `apt update && apt upgrade`

---

**🎉 Congratulations!** You've successfully deployed VulnScan to DigitalOcean!

Your vulnerability scanner is now live at `http://YOUR_IP:3000`
