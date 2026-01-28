"""Initial database schema

Revision ID: 001_initial
Revises: 
Create Date: 2024-01-15 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '001_initial'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    op.execute("CREATE TYPE assetstatus AS ENUM ('active', 'inactive', 'decommissioned')")
    op.execute("CREATE TYPE scanstatus AS ENUM ('pending', 'running', 'completed', 'failed', 'cancelled')")
    op.execute("CREATE TYPE severity AS ENUM ('critical', 'high', 'medium', 'low', 'info')")
    op.execute("CREATE TYPE findingstatus AS ENUM ('open', 'in_progress', 'resolved', 'accepted_risk', 'false_positive')")
    
    # Users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('email', sa.String(255), unique=True, nullable=False),
        sa.Column('username', sa.String(100), unique=True, nullable=False),
        sa.Column('hashed_password', sa.String(255), nullable=False),
        sa.Column('full_name', sa.String(200), nullable=True),
        sa.Column('role', sa.String(50), default='analyst'),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('last_login', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_users_email', 'users', ['email'])
    op.create_index('ix_users_username', 'users', ['username'])
    
    # Scan configs table
    op.create_table(
        'scan_configs',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('scan_type', sa.String(50), default='full'),
        sa.Column('port_range', sa.String(100), default='1-65535'),
        sa.Column('timing_template', sa.Integer(), default=3),
        sa.Column('enable_service_detection', sa.Boolean(), default=True),
        sa.Column('enable_os_detection', sa.Boolean(), default=True),
        sa.Column('enable_script_scan', sa.Boolean(), default=False),
        sa.Column('custom_scripts', postgresql.ARRAY(sa.String()), default=[]),
        sa.Column('nmap_extra_args', sa.String(500), nullable=True),
        sa.Column('schedule_cron', sa.String(100), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    
    # Assets table
    op.create_table(
        'assets',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('ip_address', postgresql.INET(), nullable=False),
        sa.Column('hostname', sa.String(255), nullable=True),
        sa.Column('mac_address', sa.String(17), nullable=True),
        sa.Column('os_family', sa.String(50), nullable=True),
        sa.Column('os_version', sa.String(100), nullable=True),
        sa.Column('status', postgresql.ENUM('active', 'inactive', 'decommissioned', name='assetstatus', create_type=False), default='active'),
        sa.Column('environment', sa.String(50), nullable=True),
        sa.Column('criticality', sa.String(20), default='medium'),
        sa.Column('owner', sa.String(100), nullable=True),
        sa.Column('tags', postgresql.ARRAY(sa.String()), default=[]),
        sa.Column('custom_attributes', postgresql.JSON(), default={}),
        sa.Column('first_seen', sa.DateTime(), default=sa.func.now()),
        sa.Column('last_seen', sa.DateTime(), default=sa.func.now()),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_assets_ip_address', 'assets', ['ip_address'])
    op.create_index('ix_assets_hostname', 'assets', ['hostname'])
    op.create_index('ix_assets_environment', 'assets', ['environment'])
    op.create_unique_constraint('uq_asset_ip', 'assets', ['ip_address'])
    
    # Services table
    op.create_table(
        'services',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('asset_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('assets.id', ondelete='CASCADE'), nullable=False),
        sa.Column('port', sa.Integer(), nullable=False),
        sa.Column('protocol', sa.String(10), default='tcp'),
        sa.Column('state', sa.String(20), default='open'),
        sa.Column('service_name', sa.String(100), nullable=True),
        sa.Column('product', sa.String(200), nullable=True),
        sa.Column('version', sa.String(100), nullable=True),
        sa.Column('extra_info', sa.Text(), nullable=True),
        sa.Column('banner', sa.Text(), nullable=True),
        sa.Column('cpe', sa.String(255), nullable=True),
        sa.Column('first_seen', sa.DateTime(), default=sa.func.now()),
        sa.Column('last_seen', sa.DateTime(), default=sa.func.now()),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_services_port', 'services', ['port'])
    op.create_index('ix_services_service_name', 'services', ['service_name'])
    op.create_unique_constraint('uq_service_port', 'services', ['asset_id', 'port', 'protocol'])
    
    # Vulnerabilities table (CVE cache)
    op.create_table(
        'vulnerabilities',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('cve_id', sa.String(20), unique=True, nullable=False),
        sa.Column('title', sa.String(500), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('cvss_v3_score', sa.Float(), nullable=True),
        sa.Column('cvss_v3_vector', sa.String(100), nullable=True),
        sa.Column('cvss_v2_score', sa.Float(), nullable=True),
        sa.Column('severity', postgresql.ENUM('critical', 'high', 'medium', 'low', 'info', name='severity', create_type=False), nullable=True),
        sa.Column('affected_cpe', postgresql.ARRAY(sa.String()), default=[]),
        sa.Column('affected_versions', postgresql.JSON(), default={}),
        sa.Column('references', postgresql.ARRAY(sa.String()), default=[]),
        sa.Column('exploit_available', sa.Boolean(), default=False),
        sa.Column('exploit_refs', postgresql.ARRAY(sa.String()), default=[]),
        sa.Column('solution', sa.Text(), nullable=True),
        sa.Column('patch_available', sa.Boolean(), default=False),
        sa.Column('published_date', sa.DateTime(), nullable=True),
        sa.Column('last_modified_date', sa.DateTime(), nullable=True),
        sa.Column('fetched_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('source', sa.String(50), default='nvd'),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_vulnerabilities_cve_id', 'vulnerabilities', ['cve_id'])
    op.create_index('ix_vulnerabilities_severity', 'vulnerabilities', ['severity'])
    op.create_index('ix_vulnerabilities_cvss_v3_score', 'vulnerabilities', ['cvss_v3_score'])
    
    # Scans table
    op.create_table(
        'scans',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('targets', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('excluded_targets', postgresql.ARRAY(sa.String()), default=[]),
        sa.Column('scan_type', sa.String(50), default='full'),
        sa.Column('port_range', sa.String(100), default='1-65535'),
        sa.Column('scan_config_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('scan_configs.id'), nullable=True),
        sa.Column('options', postgresql.JSON(), default={}),
        sa.Column('status', postgresql.ENUM('pending', 'running', 'completed', 'failed', 'cancelled', name='scanstatus', create_type=False), default='pending'),
        sa.Column('progress', sa.Integer(), default=0),
        sa.Column('started_at', sa.DateTime(), nullable=True),
        sa.Column('completed_at', sa.DateTime(), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('hosts_discovered', sa.Integer(), default=0),
        sa.Column('services_found', sa.Integer(), default=0),
        sa.Column('vulnerabilities_found', sa.Integer(), default=0),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('initiated_by', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('scheduled', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_scans_status', 'scans', ['status'])
    op.create_index('ix_scans_created_at', 'scans', ['created_at'])
    
    # Findings table
    op.create_table(
        'findings',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('asset_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('assets.id', ondelete='CASCADE'), nullable=False),
        sa.Column('service_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('services.id', ondelete='SET NULL'), nullable=True),
        sa.Column('vulnerability_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('vulnerabilities.id'), nullable=True),
        sa.Column('scan_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('scans.id', ondelete='SET NULL'), nullable=True),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('severity', postgresql.ENUM('critical', 'high', 'medium', 'low', 'info', name='severity', create_type=False), nullable=False),
        sa.Column('evidence', sa.Text(), nullable=True),
        sa.Column('proof_of_concept', sa.Text(), nullable=True),
        sa.Column('affected_component', sa.String(200), nullable=True),
        sa.Column('cvss_score', sa.Float(), nullable=True),
        sa.Column('risk_score', sa.Float(), nullable=True),
        sa.Column('status', postgresql.ENUM('open', 'in_progress', 'resolved', 'accepted_risk', 'false_positive', name='findingstatus', create_type=False), default='open'),
        sa.Column('assigned_to', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('due_date', sa.DateTime(), nullable=True),
        sa.Column('remediation_notes', sa.Text(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(), nullable=True),
        sa.Column('resolved_by', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('first_found', sa.DateTime(), default=sa.func.now()),
        sa.Column('last_found', sa.DateTime(), default=sa.func.now()),
        sa.Column('times_found', sa.Integer(), default=1),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_findings_severity', 'findings', ['severity'])
    op.create_index('ix_findings_status', 'findings', ['status'])
    op.create_index('ix_findings_asset_id', 'findings', ['asset_id'])
    op.create_unique_constraint('uq_finding_vuln_asset_service', 'findings', ['asset_id', 'vulnerability_id', 'service_id'])
    
    # API Keys table
    op.create_table(
        'api_keys',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('key_hash', sa.String(64), unique=True, nullable=False),
        sa.Column('key_prefix', sa.String(8), nullable=False),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('last_used', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
    )
    op.create_index('ix_api_keys_key_hash', 'api_keys', ['key_hash'])
    op.create_index('ix_api_keys_user_id', 'api_keys', ['user_id'])
    
    # Audit log table
    op.create_table(
        'audit_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('action', sa.String(100), nullable=False),
        sa.Column('resource_type', sa.String(50), nullable=False),
        sa.Column('resource_id', sa.String(50), nullable=True),
        sa.Column('details', postgresql.JSON(), default={}),
        sa.Column('ip_address', sa.String(45), nullable=True),
        sa.Column('user_agent', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
    )
    op.create_index('ix_audit_logs_user_id', 'audit_logs', ['user_id'])
    op.create_index('ix_audit_logs_action', 'audit_logs', ['action'])
    op.create_index('ix_audit_logs_created_at', 'audit_logs', ['created_at'])


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('audit_logs')
    op.drop_table('api_keys')
    op.drop_table('findings')
    op.drop_table('scans')
    op.drop_table('vulnerabilities')
    op.drop_table('services')
    op.drop_table('assets')
    op.drop_table('scan_configs')
    op.drop_table('users')
    
    # Drop enum types
    op.execute("DROP TYPE IF EXISTS findingstatus")
    op.execute("DROP TYPE IF EXISTS severity")
    op.execute("DROP TYPE IF EXISTS scanstatus")
    op.execute("DROP TYPE IF EXISTS assetstatus")
