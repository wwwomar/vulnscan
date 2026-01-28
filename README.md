# VulnScan - Vulnerability Scanner & Management Platform

A comprehensive vulnerability scanning and management platform built with Python, FastAPI, and React.

## Features

- **Network Discovery & Port Scanning** - Discover hosts and open ports using nmap or pure Python fallback
- **Service Detection** - Identify running services, versions, and banners
- **CVE Matching** - Automatically match discovered services to known vulnerabilities via NVD API
- **Asset Management** - Track and organize your network assets
- **Finding Workflow** - Assign, track, and remediate vulnerabilities
- **Risk Scoring** - Calculate risk scores based on CVSS and asset criticality
- **REST API** - Full-featured API for integration
- **React Dashboard** - Modern, responsive UI with real-time visibility
- **Authentication** - JWT-based auth with role-based access control
- **Scheduled Scans** - Automate recurring vulnerability assessments
- **Reports** - Generate executive summaries and detailed reports

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         React Frontend (TypeScript)                          │
│  Dashboard │ Assets │ Scans │ Findings │ Vulnerabilities │ Reports │ Settings│
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            FastAPI REST API                                  │
│        Auth │ Assets │ Scans │ Findings │ Vulnerabilities │ Reports         │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
              ┌───────────────────────┼───────────────────────┐
              ▼                       ▼                       ▼
┌─────────────────────┐ ┌─────────────────────┐ ┌─────────────────────────────┐
│   Scanner Engine    │ │   Celery Workers    │ │      PostgreSQL + Redis     │
│  nmap │ CVE Match   │ │   Background Jobs   │ │    Data │ Queue │ Cache     │
└─────────────────────┘ └─────────────────────┘ └─────────────────────────────┘
```

## Quick Start

### Prerequisites

- Python 3.11+
- Docker & Docker Compose (recommended)
- nmap (optional, for enhanced scanning)

### Option 1: Docker Compose (Recommended)

```bash
# Clone the repository
git clone https://github.com/your-org/vulnscan.git
cd vulnscan

# Create environment file
cp .env.example .env
# Edit .env with your settings

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Access the API at http://localhost:8000
# Access the dashboard at http://localhost:3000
```

### Option 2: Local Development

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows

# Install dependencies
pip install -r requirements.txt

# Start PostgreSQL and Redis (using Docker)
docker run -d --name vulnscan-postgres -e POSTGRES_USER=vulnscan -e POSTGRES_PASSWORD=vulnscan -e POSTGRES_DB=vulnscan -p 5432:5432 postgres:15
docker run -d --name vulnscan-redis -p 6379:6379 redis:7

# Run database migrations
alembic upgrade head

# Start the API server
uvicorn api.main:app --reload

# In another terminal, start Celery worker
celery -A tasks worker --loglevel=info

# In another terminal, start Celery beat (for scheduled tasks)
celery -A tasks beat --loglevel=info
```

## Usage

### Running a Scan

#### Via API

```bash
# Create a new scan
curl -X POST http://localhost:8000/api/v1/scans \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Production Network Scan",
    "targets": ["192.168.1.0/24"],
    "port_range": "1-1000"
  }'

# Check scan status
curl http://localhost:8000/api/v1/scans/{scan_id}
```

#### Via CLI

```bash
# Simple scan
python -m scanner.engine 192.168.1.0/24

# Custom port range
python -m scanner.engine -p 1-65535 192.168.1.1 192.168.1.2

# Save results to file
python -m scanner.engine -o results.json 10.0.0.0/24

# Fast timing (less accurate)
python -m scanner.engine -T4 192.168.1.0/24

# Skip CVE matching
python -m scanner.engine --no-cve 192.168.1.0/24
```

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/dashboard/stats` | GET | Dashboard statistics |
| `/api/v1/assets` | GET, POST | List/create assets |
| `/api/v1/assets/{id}` | GET, PATCH, DELETE | Asset operations |
| `/api/v1/assets/{id}/services` | GET | Asset services |
| `/api/v1/assets/{id}/findings` | GET | Asset findings |
| `/api/v1/scans` | GET, POST | List/create scans |
| `/api/v1/scans/{id}` | GET | Scan details |
| `/api/v1/scans/{id}/cancel` | POST | Cancel running scan |
| `/api/v1/vulnerabilities` | GET | List cached CVEs |
| `/api/v1/findings` | GET | List all findings |
| `/api/v1/findings/{id}` | GET, PATCH | Finding operations |
| `/api/v1/findings/{id}/resolve` | POST | Mark finding resolved |
| `/api/v1/reports/executive-summary` | GET | Executive report |
| `/health` | GET | Health check |

### Configuration

Environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql+asyncpg://...` | PostgreSQL connection string |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection string |
| `SECRET_KEY` | (required) | JWT signing key |
| `NVD_API_KEY` | (optional) | NVD API key for higher rate limits |
| `SCANNER_PORT_RANGE` | `1-1000` | Default port range |
| `SCANNER_TIMING` | `3` | nmap timing template (0-5) |

## Project Structure

```
vulnscan/
├── api/                    # FastAPI REST API
│   └── main.py            # API routes and models
├── scanner/               # Scanning engine
│   └── engine.py          # Port scanner, CVE matcher
├── models/                # Database models
│   └── database.py        # SQLAlchemy models
├── config/                # Configuration
│   └── settings.py        # Settings management
├── frontend/              # React dashboard
│   └── src/
│       └── components/
│           └── Dashboard.jsx
├── tasks.py               # Celery background tasks
├── requirements.txt       # Python dependencies
├── docker-compose.yml     # Docker orchestration
├── Dockerfile             # Container image
└── ARCHITECTURE.md        # Detailed architecture docs
```

## Security Considerations

⚠️ **Important**: Only scan networks you have explicit authorization to scan.

- Run scans from dedicated, authorized scanner IPs
- Use network segmentation to limit scanner access
- Implement proper authentication (JWT tokens)
- Enable audit logging for all scan activities
- Store credentials in secure secrets management
- Rate limit external API calls

## Development

```bash
# Run tests
pytest tests/ -v

# Format code
black .
ruff check .

# Type checking
mypy .
```

## License

MIT License - See LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## Support

- Documentation: [docs/](./docs/)
- Issues: GitHub Issues
- Security: security@your-org.com
