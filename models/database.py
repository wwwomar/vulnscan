"""
Database Models for Vulnerability Management Platform
"""

from datetime import datetime
from enum import Enum
from typing import Optional, List
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text, 
    ForeignKey, JSON, Enum as SQLEnum, Index, UniqueConstraint
)
from sqlalchemy.orm import relationship, declarative_base
from sqlalchemy.dialects.postgresql import ARRAY, INET, UUID
import uuid

Base = declarative_base()


# ============================================================================
# Enums
# ============================================================================

class AssetStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    DECOMMISSIONED = "decommissioned"


class ScanStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class Severity(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    INFO = "info"


class FindingStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    ACCEPTED_RISK = "accepted_risk"
    FALSE_POSITIVE = "false_positive"


# ============================================================================
# Core Models
# ============================================================================

class Asset(Base):
    """
    Represents a host/asset in the network inventory.
    """
    __tablename__ = "assets"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ip_address = Column(INET, nullable=False, index=True)
    hostname = Column(String(255), nullable=True)
    mac_address = Column(String(17), nullable=True)
    os_family = Column(String(50), nullable=True)  # linux, windows, macos, etc.
    os_version = Column(String(100), nullable=True)
    status = Column(SQLEnum(AssetStatus), default=AssetStatus.ACTIVE)
    
    # Metadata
    environment = Column(String(50), nullable=True)  # prod, staging, dev
    criticality = Column(String(20), default="medium")  # critical, high, medium, low
    owner = Column(String(100), nullable=True)
    tags = Column(ARRAY(String), default=[])
    custom_attributes = Column(JSON, default={})
    
    # Timestamps
    first_seen = Column(DateTime, default=datetime.utcnow)
    last_seen = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    services = relationship("Service", back_populates="asset", cascade="all, delete-orphan")
    findings = relationship("Finding", back_populates="asset", cascade="all, delete-orphan")
    
    __table_args__ = (
        UniqueConstraint('ip_address', name='uq_asset_ip'),
        Index('ix_asset_hostname', 'hostname'),
        Index('ix_asset_environment', 'environment'),
    )


class Service(Base):
    """
    Represents a network service running on an asset.
    """
    __tablename__ = "services"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    asset_id = Column(UUID(as_uuid=True), ForeignKey("assets.id", ondelete="CASCADE"), nullable=False)
    
    port = Column(Integer, nullable=False)
    protocol = Column(String(10), default="tcp")  # tcp, udp
    state = Column(String(20), default="open")  # open, closed, filtered
    
    # Service identification
    service_name = Column(String(100), nullable=True)  # http, ssh, mysql, etc.
    product = Column(String(200), nullable=True)  # Apache, OpenSSH, etc.
    version = Column(String(100), nullable=True)
    extra_info = Column(Text, nullable=True)
    banner = Column(Text, nullable=True)
    
    # CPE for vulnerability matching
    cpe = Column(String(255), nullable=True)  # cpe:2.3:a:apache:http_server:2.4.41
    
    # Timestamps
    first_seen = Column(DateTime, default=datetime.utcnow)
    last_seen = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    asset = relationship("Asset", back_populates="services")
    findings = relationship("Finding", back_populates="service")
    
    __table_args__ = (
        UniqueConstraint('asset_id', 'port', 'protocol', name='uq_service_port'),
        Index('ix_service_port', 'port'),
        Index('ix_service_name', 'service_name'),
    )


class Vulnerability(Base):
    """
    Represents a known vulnerability (CVE) from external databases.
    Cached locally for performance.
    """
    __tablename__ = "vulnerabilities"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    cve_id = Column(String(20), unique=True, nullable=False, index=True)  # CVE-2023-12345
    
    # Description
    title = Column(String(500), nullable=True)
    description = Column(Text, nullable=True)
    
    # Scoring
    cvss_v3_score = Column(Float, nullable=True)
    cvss_v3_vector = Column(String(100), nullable=True)
    cvss_v2_score = Column(Float, nullable=True)
    severity = Column(SQLEnum(Severity), nullable=True)
    
    # Affected products
    affected_cpe = Column(ARRAY(String), default=[])
    affected_versions = Column(JSON, default={})
    
    # References
    references = Column(ARRAY(String), default=[])
    exploit_available = Column(Boolean, default=False)
    exploit_refs = Column(ARRAY(String), default=[])
    
    # Remediation
    solution = Column(Text, nullable=True)
    patch_available = Column(Boolean, default=False)
    
    # Metadata
    published_date = Column(DateTime, nullable=True)
    last_modified_date = Column(DateTime, nullable=True)
    
    # Cache management
    fetched_at = Column(DateTime, default=datetime.utcnow)
    source = Column(String(50), default="nvd")  # nvd, exploitdb, custom
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    findings = relationship("Finding", back_populates="vulnerability")


class Scan(Base):
    """
    Represents a scan job/task.
    """
    __tablename__ = "scans"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    
    # Targets
    targets = Column(ARRAY(String), nullable=False)  # IPs, CIDRs, hostnames
    excluded_targets = Column(ARRAY(String), default=[])
    
    # Configuration
    scan_type = Column(String(50), default="full")  # quick, full, custom
    port_range = Column(String(100), default="1-65535")
    scan_config_id = Column(UUID(as_uuid=True), ForeignKey("scan_configs.id"), nullable=True)
    options = Column(JSON, default={})
    
    # Execution
    status = Column(SQLEnum(ScanStatus), default=ScanStatus.PENDING)
    progress = Column(Integer, default=0)  # 0-100
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, nullable=True)
    
    # Results summary
    hosts_discovered = Column(Integer, default=0)
    services_found = Column(Integer, default=0)
    vulnerabilities_found = Column(Integer, default=0)
    
    # Error handling
    error_message = Column(Text, nullable=True)
    
    # Metadata
    initiated_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    scheduled = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    config = relationship("ScanConfig", back_populates="scans")
    findings = relationship("Finding", back_populates="scan")
    user = relationship("User", back_populates="scans")
    
    __table_args__ = (
        Index('ix_scan_status', 'status'),
        Index('ix_scan_created_at', 'created_at'),
    )


class ScanConfig(Base):
    """
    Reusable scan configuration templates.
    """
    __tablename__ = "scan_configs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    
    # Scan settings
    scan_type = Column(String(50), default="full")
    port_range = Column(String(100), default="1-65535")
    timing_template = Column(Integer, default=3)  # nmap -T0 to -T5
    
    # Options
    enable_service_detection = Column(Boolean, default=True)
    enable_os_detection = Column(Boolean, default=True)
    enable_script_scan = Column(Boolean, default=False)
    custom_scripts = Column(ARRAY(String), default=[])
    nmap_extra_args = Column(String(500), nullable=True)
    
    # Scheduling
    schedule_cron = Column(String(100), nullable=True)  # "0 2 * * *" = daily at 2am
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    scans = relationship("Scan", back_populates="config")


class Finding(Base):
    """
    Represents a discovered vulnerability finding on a specific asset.
    Links vulnerabilities to assets with remediation tracking.
    """
    __tablename__ = "findings"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # Links
    asset_id = Column(UUID(as_uuid=True), ForeignKey("assets.id", ondelete="CASCADE"), nullable=False)
    service_id = Column(UUID(as_uuid=True), ForeignKey("services.id", ondelete="SET NULL"), nullable=True)
    vulnerability_id = Column(UUID(as_uuid=True), ForeignKey("vulnerabilities.id"), nullable=True)
    scan_id = Column(UUID(as_uuid=True), ForeignKey("scans.id", ondelete="SET NULL"), nullable=True)
    
    # Finding details
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    severity = Column(SQLEnum(Severity), nullable=False)
    
    # Evidence
    evidence = Column(Text, nullable=True)
    proof_of_concept = Column(Text, nullable=True)
    affected_component = Column(String(200), nullable=True)
    
    # Risk scoring
    cvss_score = Column(Float, nullable=True)
    risk_score = Column(Float, nullable=True)  # Custom calculated risk
    
    # Status & workflow
    status = Column(SQLEnum(FindingStatus), default=FindingStatus.OPEN)
    assigned_to = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    due_date = Column(DateTime, nullable=True)
    
    # Remediation
    remediation_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolved_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    
    # Tracking
    first_found = Column(DateTime, default=datetime.utcnow)
    last_found = Column(DateTime, default=datetime.utcnow)
    times_found = Column(Integer, default=1)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    asset = relationship("Asset", back_populates="findings")
    service = relationship("Service", back_populates="findings")
    vulnerability = relationship("Vulnerability", back_populates="findings")
    scan = relationship("Scan", back_populates="findings")
    assignee = relationship("User", foreign_keys=[assigned_to])
    resolver = relationship("User", foreign_keys=[resolved_by])
    
    __table_args__ = (
        Index('ix_finding_severity', 'severity'),
        Index('ix_finding_status', 'status'),
        Index('ix_finding_asset', 'asset_id'),
        UniqueConstraint('asset_id', 'vulnerability_id', 'service_id', name='uq_finding_vuln_asset_service'),
    )


class User(Base):
    """
    Platform users with authentication and authorization.
    """
    __tablename__ = "users"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False)
    username = Column(String(100), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    
    # Profile
    full_name = Column(String(200), nullable=True)
    role = Column(String(50), default="analyst")  # admin, analyst, viewer
    
    # Status
    is_active = Column(Boolean, default=True)
    last_login = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    scans = relationship("Scan", back_populates="user")


# ============================================================================
# Helper functions
# ============================================================================

def severity_from_cvss(cvss_score: Optional[float]) -> Severity:
    """Convert CVSS score to severity rating."""
    if cvss_score is None:
        return Severity.INFO
    if cvss_score >= 9.0:
        return Severity.CRITICAL
    if cvss_score >= 7.0:
        return Severity.HIGH
    if cvss_score >= 4.0:
        return Severity.MEDIUM
    if cvss_score >= 0.1:
        return Severity.LOW
    return Severity.INFO
