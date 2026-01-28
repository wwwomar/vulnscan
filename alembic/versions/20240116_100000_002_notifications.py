"""Add notifications and reports tables

Revision ID: 002_notifications
Revises: 001_initial
Create Date: 2024-01-16 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '002_notifications'
down_revision: Union[str, None] = '001_initial'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Notification channels table
    op.create_table(
        'notification_channels',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('channel_type', sa.String(50), nullable=False),  # email, slack, webhook
        sa.Column('config', postgresql.JSON(), default={}),  # channel-specific config
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_notification_channels_user_id', 'notification_channels', ['user_id'])
    
    # Notification rules table
    op.create_table(
        'notification_rules',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('channel_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('notification_channels.id', ondelete='CASCADE'), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('event_type', sa.String(50), nullable=False),  # new_finding, scan_complete, etc.
        sa.Column('severity_threshold', sa.String(20), nullable=True),  # minimum severity
        sa.Column('conditions', postgresql.JSON(), default={}),  # additional filters
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_notification_rules_user_id', 'notification_rules', ['user_id'])
    op.create_index('ix_notification_rules_event_type', 'notification_rules', ['event_type'])
    
    # Notifications history table
    op.create_table(
        'notifications',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('rule_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('notification_rules.id', ondelete='SET NULL'), nullable=True),
        sa.Column('channel_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('notification_channels.id', ondelete='SET NULL'), nullable=True),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('event_type', sa.String(50), nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('resource_type', sa.String(50), nullable=True),
        sa.Column('resource_id', sa.String(50), nullable=True),
        sa.Column('status', sa.String(20), default='pending'),  # pending, sent, failed
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('sent_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
    )
    op.create_index('ix_notifications_user_id', 'notifications', ['user_id'])
    op.create_index('ix_notifications_status', 'notifications', ['status'])
    op.create_index('ix_notifications_created_at', 'notifications', ['created_at'])
    
    # Reports table
    op.create_table(
        'reports',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('report_type', sa.String(50), nullable=False),  # executive, technical, compliance
        sa.Column('format', sa.String(20), default='pdf'),  # pdf, html, csv
        sa.Column('filters', postgresql.JSON(), default={}),  # asset filters, date range, etc.
        sa.Column('generated_by', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('file_path', sa.String(500), nullable=True),
        sa.Column('file_size', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(20), default='pending'),  # pending, generating, completed, failed
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('generated_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
    )
    op.create_index('ix_reports_generated_by', 'reports', ['generated_by'])
    op.create_index('ix_reports_report_type', 'reports', ['report_type'])
    op.create_index('ix_reports_status', 'reports', ['status'])
    
    # Scheduled reports table
    op.create_table(
        'scheduled_reports',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('report_type', sa.String(50), nullable=False),
        sa.Column('format', sa.String(20), default='pdf'),
        sa.Column('filters', postgresql.JSON(), default={}),
        sa.Column('schedule_cron', sa.String(100), nullable=False),  # cron expression
        sa.Column('recipients', postgresql.ARRAY(sa.String()), default=[]),  # email addresses
        sa.Column('created_by', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('last_run', sa.DateTime(), nullable=True),
        sa.Column('next_run', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index('ix_scheduled_reports_is_active', 'scheduled_reports', ['is_active'])
    
    # Asset groups table
    op.create_table(
        'asset_groups',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('filter_rules', postgresql.JSON(), default={}),  # dynamic membership rules
        sa.Column('created_by', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('created_at', sa.DateTime(), default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()),
    )
    
    # Asset group membership (many-to-many)
    op.create_table(
        'asset_group_members',
        sa.Column('asset_group_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('asset_groups.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('asset_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('assets.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('added_at', sa.DateTime(), default=sa.func.now()),
    )
    op.create_index('ix_asset_group_members_asset_id', 'asset_group_members', ['asset_id'])
    
    # Add notification preferences to users
    op.add_column('users', sa.Column('notification_preferences', postgresql.JSON(), default={}))
    
    # Add additional indices for common queries
    op.create_index('ix_findings_first_found', 'findings', ['first_found'])
    op.create_index('ix_findings_assigned_to', 'findings', ['assigned_to'])
    op.create_index('ix_assets_criticality', 'assets', ['criticality'])
    op.create_index('ix_assets_status', 'assets', ['status'])


def downgrade() -> None:
    # Drop indices
    op.drop_index('ix_assets_status', 'assets')
    op.drop_index('ix_assets_criticality', 'assets')
    op.drop_index('ix_findings_assigned_to', 'findings')
    op.drop_index('ix_findings_first_found', 'findings')
    
    # Remove column from users
    op.drop_column('users', 'notification_preferences')
    
    # Drop tables
    op.drop_table('asset_group_members')
    op.drop_table('asset_groups')
    op.drop_table('scheduled_reports')
    op.drop_table('reports')
    op.drop_table('notifications')
    op.drop_table('notification_rules')
    op.drop_table('notification_channels')
