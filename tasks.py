"""
Celery Task Definitions for Vulnerability Scanner

Background tasks for:
- Running scans asynchronously
- Scheduled recurring scans
- CVE database updates
- Report generation
"""

import os
from datetime import datetime, timedelta
from celery import Celery
from celery.schedules import crontab

# Initialize Celery
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "vulnscan",
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=["tasks"]
)

# Celery configuration
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,  # 1 hour max per task
    worker_prefetch_multiplier=1,  # One task at a time per worker
    result_expires=86400,  # Results expire after 24 hours
)

# Scheduled tasks (Celery Beat)
celery_app.conf.beat_schedule = {
    # Update CVE database daily at 3 AM
    "update-cve-database": {
        "task": "tasks.update_cve_database",
        "schedule": crontab(hour=3, minute=0),
    },
    # Clean up old scan results weekly
    "cleanup-old-scans": {
        "task": "tasks.cleanup_old_data",
        "schedule": crontab(hour=4, minute=0, day_of_week="sunday"),
    },
    # Generate weekly summary report
    "weekly-report": {
        "task": "tasks.generate_weekly_report",
        "schedule": crontab(hour=8, minute=0, day_of_week="monday"),
    },
}


# ============================================================================
# Scan Tasks
# ============================================================================

@celery_app.task(bind=True, max_retries=3)
def run_vulnerability_scan(self, scan_id: str, targets: list, options: dict = None):
    """
    Execute a vulnerability scan as a background task.
    
    Args:
        scan_id: UUID of the scan record
        targets: List of IPs, hostnames, or CIDR ranges
        options: Optional scan configuration
    """
    import asyncio
    from scanner.engine import VulnerabilityScanner, ScanConfig
    
    options = options or {}
    
    config = ScanConfig(
        port_range=options.get("port_range", "1-1000"),
        timing_template=options.get("timing", 3),
        enable_service_detection=options.get("service_detection", True),
        enable_os_detection=options.get("os_detection", False),
    )
    
    scanner = VulnerabilityScanner(config)
    
    def update_progress(current, total, host):
        """Update task progress metadata."""
        progress = int((current / total) * 100) if total > 0 else 0
        self.update_state(
            state="PROGRESS",
            meta={
                "current": current,
                "total": total,
                "progress": progress,
                "current_host": host
            }
        )
    
    try:
        # Run the async scan in the event loop
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        results = loop.run_until_complete(
            scanner.scan(
                targets,
                match_cves=options.get("match_cves", True),
                progress_callback=update_progress
            )
        )
        
        loop.close()
        
        return {
            "scan_id": scan_id,
            "status": "completed",
            "results": results
        }
        
    except Exception as e:
        self.retry(exc=e, countdown=60)  # Retry after 60 seconds


@celery_app.task
def run_scheduled_scan(config_id: str):
    """
    Execute a scheduled scan based on saved configuration.
    
    Args:
        config_id: UUID of the scan configuration
    """
    # In production, load config from database
    # config = ScanConfig.get(config_id)
    # targets = config.targets
    # run_vulnerability_scan.delay(scan_id, targets, config.options)
    pass


# ============================================================================
# CVE Database Tasks
# ============================================================================

@celery_app.task
def update_cve_database():
    """
    Update local CVE cache from NVD API.
    Fetches recent CVEs (last 7 days) and updates local database.
    """
    import asyncio
    import aiohttp
    
    NVD_API_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"
    
    async def fetch_recent_cves():
        """Fetch CVEs modified in the last 7 days."""
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=7)
        
        params = {
            "lastModStartDate": start_date.strftime("%Y-%m-%dT%H:%M:%S.000"),
            "lastModEndDate": end_date.strftime("%Y-%m-%dT%H:%M:%S.000"),
            "resultsPerPage": 2000
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.get(NVD_API_URL, params=params) as response:
                if response.status == 200:
                    data = await response.json()
                    return data.get("vulnerabilities", [])
                return []
    
    # Run async function
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    cves = loop.run_until_complete(fetch_recent_cves())
    loop.close()
    
    # Process and store CVEs
    updated_count = 0
    for item in cves:
        cve_data = item.get("cve", {})
        # In production, save to database
        # Vulnerability.upsert(cve_data)
        updated_count += 1
    
    return {
        "status": "completed",
        "cves_updated": updated_count,
        "timestamp": datetime.utcnow().isoformat()
    }


@celery_app.task
def lookup_cve(cve_id: str):
    """
    Lookup a specific CVE and cache it.
    
    Args:
        cve_id: CVE identifier (e.g., "CVE-2023-12345")
    """
    import asyncio
    from scanner.engine import CVEMatcher
    
    async def fetch_cve():
        async with CVEMatcher() as matcher:
            results = await matcher.search_by_keyword(cve_id, limit=1)
            return results[0] if results else None
    
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    cve = loop.run_until_complete(fetch_cve())
    loop.close()
    
    return cve


# ============================================================================
# Maintenance Tasks
# ============================================================================

@celery_app.task
def cleanup_old_data(days: int = 90):
    """
    Clean up old scan data and resolved findings.
    
    Args:
        days: Delete data older than this many days
    """
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    
    # In production, delete from database
    # deleted_scans = Scan.delete_older_than(cutoff_date)
    # deleted_findings = Finding.delete_resolved_older_than(cutoff_date)
    
    return {
        "status": "completed",
        "cutoff_date": cutoff_date.isoformat(),
        # "deleted_scans": deleted_scans,
        # "deleted_findings": deleted_findings
    }


@celery_app.task
def generate_weekly_report():
    """
    Generate and email weekly vulnerability report.
    """
    # In production:
    # 1. Query database for metrics
    # 2. Generate PDF report
    # 3. Send via email
    
    return {
        "status": "completed",
        "report_date": datetime.utcnow().isoformat()
    }


# ============================================================================
# Notification Tasks
# ============================================================================

@celery_app.task
def send_alert(finding_id: str, channels: list = None):
    """
    Send alert notification for a critical finding.
    
    Args:
        finding_id: UUID of the finding
        channels: List of notification channels (email, slack, webhook)
    """
    channels = channels or ["email"]
    
    # In production:
    # finding = Finding.get(finding_id)
    # for channel in channels:
    #     if channel == "email":
    #         send_email_alert(finding)
    #     elif channel == "slack":
    #         send_slack_alert(finding)
    #     elif channel == "webhook":
    #         send_webhook_alert(finding)
    
    return {
        "finding_id": finding_id,
        "channels_notified": channels,
        "timestamp": datetime.utcnow().isoformat()
    }


@celery_app.task
def send_scan_completion_notification(scan_id: str, user_email: str):
    """
    Notify user when their scan completes.
    """
    # In production, send email or push notification
    return {
        "scan_id": scan_id,
        "notified": user_email,
        "timestamp": datetime.utcnow().isoformat()
    }
