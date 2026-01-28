"""
Vulnerability Management Platform - REST API

FastAPI-based REST API for the vulnerability management platform.
"""

from datetime import datetime
from typing import Optional, List
from uuid import UUID
import asyncio

from fastapi import FastAPI, HTTPException, Depends, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, IPvAnyAddress
from enum import Enum

# In production, these would be proper database connections
# For now, using in-memory storage for demonstration
from contextlib import asynccontextmanager

# Import auth routes
from api.routes_auth import router as auth_router


# ============================================================================
# Pydantic Models (Request/Response Schemas)
# ============================================================================

class SeverityEnum(str, Enum):
    critical = "critical"
    high = "high"
    medium = "medium"
    low = "low"
    info = "info"


class ScanStatusEnum(str, Enum):
    pending = "pending"
    running = "running"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class FindingStatusEnum(str, Enum):
    open = "open"
    in_progress = "in_progress"
    resolved = "resolved"
    accepted_risk = "accepted_risk"
    false_positive = "false_positive"


# --- Asset Schemas ---

class AssetBase(BaseModel):
    ip_address: str
    hostname: Optional[str] = None
    environment: Optional[str] = None
    criticality: str = "medium"
    owner: Optional[str] = None
    tags: List[str] = []


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    hostname: Optional[str] = None
    environment: Optional[str] = None
    criticality: Optional[str] = None
    owner: Optional[str] = None
    tags: Optional[List[str]] = None


class AssetResponse(AssetBase):
    id: str
    status: str
    os_family: Optional[str] = None
    os_version: Optional[str] = None
    first_seen: datetime
    last_seen: datetime
    open_findings_count: int = 0
    critical_findings_count: int = 0

    class Config:
        from_attributes = True


# --- Service Schemas ---

class ServiceResponse(BaseModel):
    id: str
    port: int
    protocol: str
    state: str
    service_name: Optional[str] = None
    product: Optional[str] = None
    version: Optional[str] = None
    cpe: Optional[str] = None
    first_seen: datetime
    last_seen: datetime


# --- Scan Schemas ---

class ScanCreate(BaseModel):
    name: str
    targets: List[str] = Field(..., min_length=1, description="IPs, hostnames, or CIDR ranges")
    excluded_targets: List[str] = []
    scan_type: str = "full"
    port_range: str = "1-65535"
    options: dict = {}


class ScanResponse(BaseModel):
    id: str
    name: str
    targets: List[str]
    scan_type: str
    status: ScanStatusEnum
    progress: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    hosts_discovered: int = 0
    services_found: int = 0
    vulnerabilities_found: int = 0
    error_message: Optional[str] = None
    created_at: datetime


# --- Vulnerability Schemas ---

class VulnerabilityResponse(BaseModel):
    id: str
    cve_id: str
    title: Optional[str] = None
    description: Optional[str] = None
    cvss_v3_score: Optional[float] = None
    severity: Optional[SeverityEnum] = None
    exploit_available: bool = False
    patch_available: bool = False
    affected_assets_count: int = 0
    published_date: Optional[datetime] = None


# --- Finding Schemas ---

class FindingCreate(BaseModel):
    asset_id: str
    vulnerability_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    severity: SeverityEnum
    evidence: Optional[str] = None


class FindingUpdate(BaseModel):
    status: Optional[FindingStatusEnum] = None
    assigned_to: Optional[str] = None
    due_date: Optional[datetime] = None
    remediation_notes: Optional[str] = None


class FindingResponse(BaseModel):
    id: str
    asset_id: str
    asset_ip: str
    asset_hostname: Optional[str] = None
    vulnerability_id: Optional[str] = None
    cve_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    severity: SeverityEnum
    cvss_score: Optional[float] = None
    status: FindingStatusEnum
    assigned_to: Optional[str] = None
    due_date: Optional[datetime] = None
    first_found: datetime
    last_found: datetime
    times_found: int = 1


# --- Dashboard Schemas ---

class DashboardStats(BaseModel):
    total_assets: int
    active_assets: int
    total_vulnerabilities: int
    open_findings: int
    critical_findings: int
    high_findings: int
    medium_findings: int
    low_findings: int
    scans_last_7_days: int
    findings_resolved_last_7_days: int


class SeverityTrend(BaseModel):
    date: str
    critical: int
    high: int
    medium: int
    low: int


# ============================================================================
# In-Memory Storage (Replace with actual DB in production)
# ============================================================================

class InMemoryDB:
    def __init__(self):
        self.assets = {}
        self.services = {}
        self.scans = {}
        self.vulnerabilities = {}
        self.findings = {}
        self.users = {}

db = InMemoryDB()


# ============================================================================
# FastAPI Application
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting Vulnerability Management Platform API...")
    yield
    # Shutdown
    print("Shutting down...")


app = FastAPI(
    title="Vulnerability Management Platform",
    description="API for vulnerability scanning and management",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include authentication routes
app.include_router(auth_router)


# ============================================================================
# API Routes - Dashboard
# ============================================================================

@app.get("/api/v1/dashboard/stats", response_model=DashboardStats, tags=["Dashboard"])
async def get_dashboard_stats():
    """Get overview statistics for the dashboard."""
    # In production, these would be database queries
    findings_by_severity = {"critical": 0, "high": 0, "medium": 0, "low": 0}
    open_findings = 0
    
    for finding in db.findings.values():
        if finding.get("status") == "open":
            open_findings += 1
            sev = finding.get("severity", "low")
            if sev in findings_by_severity:
                findings_by_severity[sev] += 1
    
    return DashboardStats(
        total_assets=len(db.assets),
        active_assets=len([a for a in db.assets.values() if a.get("status") == "active"]),
        total_vulnerabilities=len(db.vulnerabilities),
        open_findings=open_findings,
        critical_findings=findings_by_severity["critical"],
        high_findings=findings_by_severity["high"],
        medium_findings=findings_by_severity["medium"],
        low_findings=findings_by_severity["low"],
        scans_last_7_days=len(db.scans),  # Simplified
        findings_resolved_last_7_days=0
    )


@app.get("/api/v1/dashboard/severity-trend", response_model=List[SeverityTrend], tags=["Dashboard"])
async def get_severity_trend(days: int = Query(30, ge=1, le=90)):
    """Get vulnerability severity trends over time."""
    # Placeholder - would query time-series data in production
    return []


# ============================================================================
# API Routes - Assets
# ============================================================================

@app.get("/api/v1/assets", response_model=List[AssetResponse], tags=["Assets"])
async def list_assets(
    environment: Optional[str] = None,
    criticality: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    """List all assets with optional filtering."""
    assets = list(db.assets.values())
    
    # Apply filters
    if environment:
        assets = [a for a in assets if a.get("environment") == environment]
    if criticality:
        assets = [a for a in assets if a.get("criticality") == criticality]
    if status:
        assets = [a for a in assets if a.get("status") == status]
    if search:
        search_lower = search.lower()
        assets = [a for a in assets if 
                  search_lower in a.get("ip_address", "").lower() or
                  search_lower in (a.get("hostname") or "").lower()]
    
    # Pagination
    return assets[skip:skip + limit]


@app.post("/api/v1/assets", response_model=AssetResponse, status_code=201, tags=["Assets"])
async def create_asset(asset: AssetCreate):
    """Create a new asset."""
    import uuid
    
    asset_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    asset_data = {
        "id": asset_id,
        **asset.model_dump(),
        "status": "active",
        "os_family": None,
        "os_version": None,
        "first_seen": now,
        "last_seen": now,
        "open_findings_count": 0,
        "critical_findings_count": 0
    }
    
    db.assets[asset_id] = asset_data
    return asset_data


@app.get("/api/v1/assets/{asset_id}", response_model=AssetResponse, tags=["Assets"])
async def get_asset(asset_id: str):
    """Get a specific asset by ID."""
    if asset_id not in db.assets:
        raise HTTPException(status_code=404, detail="Asset not found")
    return db.assets[asset_id]


@app.patch("/api/v1/assets/{asset_id}", response_model=AssetResponse, tags=["Assets"])
async def update_asset(asset_id: str, asset_update: AssetUpdate):
    """Update an asset."""
    if asset_id not in db.assets:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    asset = db.assets[asset_id]
    update_data = asset_update.model_dump(exclude_unset=True)
    asset.update(update_data)
    
    return asset


@app.delete("/api/v1/assets/{asset_id}", status_code=204, tags=["Assets"])
async def delete_asset(asset_id: str):
    """Delete an asset."""
    if asset_id not in db.assets:
        raise HTTPException(status_code=404, detail="Asset not found")
    del db.assets[asset_id]


@app.get("/api/v1/assets/{asset_id}/services", response_model=List[ServiceResponse], tags=["Assets"])
async def get_asset_services(asset_id: str):
    """Get all services for an asset."""
    if asset_id not in db.assets:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    return [s for s in db.services.values() if s.get("asset_id") == asset_id]


@app.get("/api/v1/assets/{asset_id}/findings", response_model=List[FindingResponse], tags=["Assets"])
async def get_asset_findings(asset_id: str, status: Optional[FindingStatusEnum] = None):
    """Get all findings for an asset."""
    if asset_id not in db.assets:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    findings = [f for f in db.findings.values() if f.get("asset_id") == asset_id]
    if status:
        findings = [f for f in findings if f.get("status") == status.value]
    
    return findings


# ============================================================================
# API Routes - Scans
# ============================================================================

@app.get("/api/v1/scans", response_model=List[ScanResponse], tags=["Scans"])
async def list_scans(
    status: Optional[ScanStatusEnum] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    """List all scans with optional filtering."""
    scans = list(db.scans.values())
    
    if status:
        scans = [s for s in scans if s.get("status") == status.value]
    
    # Sort by created_at descending
    scans.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    
    return scans[skip:skip + limit]


@app.post("/api/v1/scans", response_model=ScanResponse, status_code=201, tags=["Scans"])
async def create_scan(scan: ScanCreate, background_tasks: BackgroundTasks):
    """Create and start a new scan."""
    import uuid
    
    scan_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    scan_data = {
        "id": scan_id,
        **scan.model_dump(),
        "status": "pending",
        "progress": 0,
        "started_at": None,
        "completed_at": None,
        "hosts_discovered": 0,
        "services_found": 0,
        "vulnerabilities_found": 0,
        "error_message": None,
        "created_at": now
    }
    
    db.scans[scan_id] = scan_data
    
    # Start scan in background
    background_tasks.add_task(run_scan_task, scan_id)
    
    return scan_data


@app.get("/api/v1/scans/{scan_id}", response_model=ScanResponse, tags=["Scans"])
async def get_scan(scan_id: str):
    """Get a specific scan by ID."""
    if scan_id not in db.scans:
        raise HTTPException(status_code=404, detail="Scan not found")
    return db.scans[scan_id]


@app.post("/api/v1/scans/{scan_id}/cancel", response_model=ScanResponse, tags=["Scans"])
async def cancel_scan(scan_id: str):
    """Cancel a running scan."""
    if scan_id not in db.scans:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    scan = db.scans[scan_id]
    if scan["status"] not in ["pending", "running"]:
        raise HTTPException(status_code=400, detail="Scan cannot be cancelled")
    
    scan["status"] = "cancelled"
    scan["completed_at"] = datetime.utcnow()
    
    return scan


async def run_scan_task(scan_id: str):
    """Background task to run a scan."""
    # Import here to avoid circular imports
    from scanner.engine import VulnerabilityScanner, ScanConfig
    
    scan = db.scans.get(scan_id)
    if not scan:
        return
    
    try:
        scan["status"] = "running"
        scan["started_at"] = datetime.utcnow()
        
        config = ScanConfig(
            port_range=scan.get("port_range", "1-1000"),
        )
        
        scanner = VulnerabilityScanner(config)
        
        def progress_callback(current, total, host):
            scan["progress"] = int((current / total) * 100) if total > 0 else 0
        
        results = await scanner.scan(
            scan["targets"],
            progress_callback=progress_callback
        )
        
        # Process results
        scan["hosts_discovered"] = results["scan"]["total_hosts"]
        scan["services_found"] = results["scan"]["total_open_ports"]
        scan["vulnerabilities_found"] = len(results.get("vulnerabilities", []))
        scan["status"] = "completed"
        scan["progress"] = 100
        scan["completed_at"] = datetime.utcnow()
        
        # Create/update assets and findings from results
        for host_data in results.get("hosts", []):
            await process_scan_host(host_data, scan_id)
        
        for vuln_data in results.get("vulnerabilities", []):
            await process_scan_vulnerability(vuln_data, scan_id)
            
    except Exception as e:
        scan["status"] = "failed"
        scan["error_message"] = str(e)
        scan["completed_at"] = datetime.utcnow()


async def process_scan_host(host_data: dict, scan_id: str):
    """Process a discovered host from scan results."""
    import uuid
    
    ip = host_data.get("ip_address")
    
    # Find or create asset
    existing = next((a for a in db.assets.values() if a.get("ip_address") == ip), None)
    
    if existing:
        existing["last_seen"] = datetime.utcnow()
        existing["os_family"] = host_data.get("os_family") or existing.get("os_family")
        existing["os_version"] = host_data.get("os_version") or existing.get("os_version")
        asset_id = existing["id"]
    else:
        asset_id = str(uuid.uuid4())
        now = datetime.utcnow()
        db.assets[asset_id] = {
            "id": asset_id,
            "ip_address": ip,
            "hostname": host_data.get("hostname"),
            "os_family": host_data.get("os_family"),
            "os_version": host_data.get("os_version"),
            "status": "active",
            "environment": None,
            "criticality": "medium",
            "owner": None,
            "tags": [],
            "first_seen": now,
            "last_seen": now,
            "open_findings_count": 0,
            "critical_findings_count": 0
        }
    
    # Process services
    for port_data in host_data.get("ports", []):
        service_id = str(uuid.uuid4())
        db.services[service_id] = {
            "id": service_id,
            "asset_id": asset_id,
            "port": port_data.get("port"),
            "protocol": port_data.get("protocol", "tcp"),
            "state": port_data.get("state", "open"),
            "service_name": port_data.get("service"),
            "product": port_data.get("product"),
            "version": port_data.get("version"),
            "cpe": port_data.get("cpe"),
            "first_seen": datetime.utcnow(),
            "last_seen": datetime.utcnow()
        }


async def process_scan_vulnerability(vuln_data: dict, scan_id: str):
    """Process a discovered vulnerability from scan results."""
    import uuid
    
    cve_id = vuln_data.get("cve_id")
    if not cve_id:
        return
    
    # Cache vulnerability
    if cve_id not in [v.get("cve_id") for v in db.vulnerabilities.values()]:
        vuln_id = str(uuid.uuid4())
        cvss = vuln_data.get("cvss_v3_score") or vuln_data.get("cvss_v2_score")
        severity = "info"
        if cvss:
            if cvss >= 9.0:
                severity = "critical"
            elif cvss >= 7.0:
                severity = "high"
            elif cvss >= 4.0:
                severity = "medium"
            elif cvss >= 0.1:
                severity = "low"
        
        db.vulnerabilities[vuln_id] = {
            "id": vuln_id,
            "cve_id": cve_id,
            "title": vuln_data.get("description", "")[:200] if vuln_data.get("description") else None,
            "description": vuln_data.get("description"),
            "cvss_v3_score": vuln_data.get("cvss_v3_score"),
            "severity": severity,
            "exploit_available": False,
            "patch_available": False,
            "affected_assets_count": 0,
            "published_date": vuln_data.get("published")
        }
    
    # Create finding
    host_ip = vuln_data.get("host")
    asset = next((a for a in db.assets.values() if a.get("ip_address") == host_ip), None)
    
    if asset:
        finding_id = str(uuid.uuid4())
        db.findings[finding_id] = {
            "id": finding_id,
            "asset_id": asset["id"],
            "asset_ip": host_ip,
            "asset_hostname": asset.get("hostname"),
            "vulnerability_id": vuln_id,
            "cve_id": cve_id,
            "title": f"{cve_id} - {vuln_data.get('service', 'Unknown')} on port {vuln_data.get('port')}",
            "description": vuln_data.get("description"),
            "severity": severity,
            "cvss_score": cvss,
            "status": "open",
            "assigned_to": None,
            "due_date": None,
            "first_found": datetime.utcnow(),
            "last_found": datetime.utcnow(),
            "times_found": 1
        }


# ============================================================================
# API Routes - Vulnerabilities
# ============================================================================

@app.get("/api/v1/vulnerabilities", response_model=List[VulnerabilityResponse], tags=["Vulnerabilities"])
async def list_vulnerabilities(
    severity: Optional[SeverityEnum] = None,
    exploit_available: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    """List all cached vulnerabilities."""
    vulns = list(db.vulnerabilities.values())
    
    if severity:
        vulns = [v for v in vulns if v.get("severity") == severity.value]
    if exploit_available is not None:
        vulns = [v for v in vulns if v.get("exploit_available") == exploit_available]
    if search:
        search_lower = search.lower()
        vulns = [v for v in vulns if 
                 search_lower in v.get("cve_id", "").lower() or
                 search_lower in (v.get("description") or "").lower()]
    
    return vulns[skip:skip + limit]


@app.get("/api/v1/vulnerabilities/{vuln_id}", response_model=VulnerabilityResponse, tags=["Vulnerabilities"])
async def get_vulnerability(vuln_id: str):
    """Get a specific vulnerability by ID."""
    if vuln_id not in db.vulnerabilities:
        raise HTTPException(status_code=404, detail="Vulnerability not found")
    return db.vulnerabilities[vuln_id]


# ============================================================================
# API Routes - Findings
# ============================================================================

@app.get("/api/v1/findings", response_model=List[FindingResponse], tags=["Findings"])
async def list_findings(
    status: Optional[FindingStatusEnum] = None,
    severity: Optional[SeverityEnum] = None,
    asset_id: Optional[str] = None,
    assigned_to: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    """List all findings with optional filtering."""
    findings = list(db.findings.values())
    
    if status:
        findings = [f for f in findings if f.get("status") == status.value]
    if severity:
        findings = [f for f in findings if f.get("severity") == severity.value]
    if asset_id:
        findings = [f for f in findings if f.get("asset_id") == asset_id]
    if assigned_to:
        findings = [f for f in findings if f.get("assigned_to") == assigned_to]
    
    # Sort by severity (critical first), then by first_found
    severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
    findings.sort(key=lambda x: (severity_order.get(x.get("severity"), 5), x.get("first_found", "")))
    
    return findings[skip:skip + limit]


@app.get("/api/v1/findings/{finding_id}", response_model=FindingResponse, tags=["Findings"])
async def get_finding(finding_id: str):
    """Get a specific finding by ID."""
    if finding_id not in db.findings:
        raise HTTPException(status_code=404, detail="Finding not found")
    return db.findings[finding_id]


@app.patch("/api/v1/findings/{finding_id}", response_model=FindingResponse, tags=["Findings"])
async def update_finding(finding_id: str, finding_update: FindingUpdate):
    """Update a finding (status, assignment, remediation notes)."""
    if finding_id not in db.findings:
        raise HTTPException(status_code=404, detail="Finding not found")
    
    finding = db.findings[finding_id]
    update_data = finding_update.model_dump(exclude_unset=True)
    
    # Convert enum to string if present
    if "status" in update_data and update_data["status"]:
        update_data["status"] = update_data["status"].value
    
    finding.update(update_data)
    
    return finding


@app.post("/api/v1/findings/{finding_id}/resolve", response_model=FindingResponse, tags=["Findings"])
async def resolve_finding(finding_id: str, notes: Optional[str] = None):
    """Mark a finding as resolved."""
    if finding_id not in db.findings:
        raise HTTPException(status_code=404, detail="Finding not found")
    
    finding = db.findings[finding_id]
    finding["status"] = "resolved"
    finding["resolved_at"] = datetime.utcnow()
    if notes:
        finding["remediation_notes"] = notes
    
    return finding


# ============================================================================
# API Routes - Reports
# ============================================================================

@app.get("/api/v1/reports/executive-summary", tags=["Reports"])
async def get_executive_summary():
    """Generate executive summary report data."""
    total_findings = len(db.findings)
    open_findings = len([f for f in db.findings.values() if f.get("status") == "open"])
    
    findings_by_severity = {}
    for finding in db.findings.values():
        sev = finding.get("severity", "info")
        findings_by_severity[sev] = findings_by_severity.get(sev, 0) + 1
    
    return {
        "report_date": datetime.utcnow().isoformat(),
        "total_assets": len(db.assets),
        "total_findings": total_findings,
        "open_findings": open_findings,
        "resolved_findings": total_findings - open_findings,
        "findings_by_severity": findings_by_severity,
        "risk_score": calculate_risk_score(),
        "top_vulnerabilities": get_top_vulnerabilities(5),
        "most_vulnerable_assets": get_most_vulnerable_assets(5)
    }


def calculate_risk_score() -> float:
    """Calculate overall risk score (0-100)."""
    if not db.findings:
        return 0.0
    
    severity_weights = {"critical": 10, "high": 5, "medium": 2, "low": 1, "info": 0}
    total_weight = 0
    
    for finding in db.findings.values():
        if finding.get("status") == "open":
            sev = finding.get("severity", "info")
            total_weight += severity_weights.get(sev, 0)
    
    # Normalize to 0-100 scale
    max_possible = len(db.findings) * 10
    return min(100, (total_weight / max_possible) * 100) if max_possible > 0 else 0


def get_top_vulnerabilities(limit: int) -> List[dict]:
    """Get most common vulnerabilities."""
    vuln_counts = {}
    for finding in db.findings.values():
        cve = finding.get("cve_id")
        if cve:
            vuln_counts[cve] = vuln_counts.get(cve, 0) + 1
    
    sorted_vulns = sorted(vuln_counts.items(), key=lambda x: x[1], reverse=True)
    return [{"cve_id": cve, "count": count} for cve, count in sorted_vulns[:limit]]


def get_most_vulnerable_assets(limit: int) -> List[dict]:
    """Get assets with most findings."""
    asset_counts = {}
    for finding in db.findings.values():
        if finding.get("status") == "open":
            asset_id = finding.get("asset_id")
            if asset_id:
                asset_counts[asset_id] = asset_counts.get(asset_id, 0) + 1
    
    sorted_assets = sorted(asset_counts.items(), key=lambda x: x[1], reverse=True)
    result = []
    for asset_id, count in sorted_assets[:limit]:
        asset = db.assets.get(asset_id, {})
        result.append({
            "asset_id": asset_id,
            "ip_address": asset.get("ip_address"),
            "hostname": asset.get("hostname"),
            "finding_count": count
        })
    return result


# ============================================================================
# Health Check
# ============================================================================

@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "version": "1.0.0"
    }


# ============================================================================
# Main Entry Point
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
