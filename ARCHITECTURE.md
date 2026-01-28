# Vulnerability Scanner & Management Platform

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (React)                                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│  │Dashboard │ │  Assets  │ │  Vulns   │ │  Scans   │ │     Reports      │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            REST API (FastAPI)                                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│  │  /assets │ │  /vulns  │ │  /scans  │ │ /reports │ │   /integrations  │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
┌───────────────────────┐ ┌───────────────────┐ ┌───────────────────────────┐
│    Scanner Engine     │ │   Vuln Database   │ │     Task Queue            │
│  ┌─────────────────┐  │ │  ┌─────────────┐  │ │  ┌─────────────────────┐  │
│  │ Port Scanner    │  │ │  │ NVD/CVE API │  │ │  │ Celery + Redis      │  │
│  │ Service Detect  │  │ │  │ ExploitDB   │  │ │  │ Scheduled Scans     │  │
│  │ Banner Grabbing │  │ │  │ Custom DB   │  │ │  │ Async Processing    │  │
│  │ CVE Matching    │  │ │  └─────────────┘  │ │  └─────────────────────┘  │
│  └─────────────────┘  │ └───────────────────┘ └───────────────────────────┘
└───────────────────────┘
                    │                 │                 │
                    └─────────────────┼─────────────────┘
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         PostgreSQL Database                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│  │  assets  │ │  vulns   │ │  scans   │ │ findings │ │     cve_cache    │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Scanner Engine (`/scanner`)
- **Network Discovery**: ICMP ping, ARP scanning, TCP SYN scanning
- **Port Scanner**: Full/top ports scanning with service detection
- **Service Fingerprinting**: Banner grabbing, version detection
- **CVE Matching**: Match discovered services to known vulnerabilities

### 2. Vulnerability Database (`/services`)
- **NVD Integration**: NIST National Vulnerability Database API
- **CVE Lookup**: Search and cache CVE data
- **CVSS Scoring**: Calculate and display risk scores
- **CPE Matching**: Common Platform Enumeration for accurate matching

### 3. Asset Management (`/models`)
- **Host Inventory**: Track all discovered hosts
- **Service Catalog**: Map services to hosts
- **Tagging & Grouping**: Organize assets by environment, criticality
- **Change Tracking**: Detect new/removed assets between scans

### 4. API Layer (`/api`)
- **RESTful Endpoints**: CRUD for all entities
- **Authentication**: JWT-based auth with role-based access
- **Rate Limiting**: Protect against abuse
- **Webhooks**: Notify external systems of findings

### 5. Task Queue
- **Scheduled Scans**: Cron-based recurring scans
- **Async Processing**: Non-blocking scan execution
- **Job Management**: Cancel, pause, resume scans

## Database Schema

### Core Tables
- `assets` - Hosts, IPs, hostnames, metadata
- `services` - Ports, protocols, versions per asset
- `vulnerabilities` - Discovered vulns linked to assets
- `scans` - Scan jobs with status and results
- `scan_configs` - Reusable scan configurations
- `cve_cache` - Cached CVE data from NVD
- `users` - Platform users and permissions
- `findings` - Individual vulnerability findings with remediation status

## Tech Stack

| Component | Technology |
|-----------|------------|
| Backend API | Python 3.11+ / FastAPI |
| Scanner | Python (python-nmap, scapy) |
| Database | PostgreSQL 15+ |
| Cache | Redis |
| Task Queue | Celery |
| Frontend | React + TypeScript |
| Containerization | Docker / Docker Compose |

## Getting Started

```bash
# Install dependencies
pip install -r requirements.txt

# Set up database
docker-compose up -d postgres redis

# Run migrations
alembic upgrade head

# Start API server
uvicorn api.main:app --reload

# Start Celery worker
celery -A tasks worker --loglevel=info

# Start frontend
cd frontend && npm run dev
```

## Security Considerations

- All scan traffic should be from authorized, dedicated scanner IPs
- Implement proper authentication and authorization
- Log all scan activities for audit trails
- Rate limit external API calls (NVD, etc.)
- Store credentials securely (secrets management)
- Ensure you have authorization to scan target networks
