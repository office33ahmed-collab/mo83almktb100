# Sultan data model — first implementation

This document defines the first persistent data layer for the Sultan dashboard. It is provider-neutral; no live customer or employee data is stored here.

## Access model
- One human administrator: the office owner.
- Employees are directory records for management and task assignment only; they do not receive dashboard accounts.
- AI agents are managed service definitions, not login identities.
- Sensitive legal, financial, settlement, admission, waiver, filing, and contract decisions require the administrator's explicit approval.

## Initial entities

### staff
- id (UUID, primary key)
- full_name
- job_title
- department
- active
- created_at, updated_at

### agents
- id (UUID, primary key)
- name
- purpose
- status (planned, configured, active, paused, error)
- allowed_capabilities (JSON)
- requires_approval_for (JSON)
- created_at, updated_at

### tasks
- id (UUID, primary key)
- title
- description
- assigned_staff_id (nullable FK to staff.id)
- assigned_agent_id (nullable FK to agents.id)
- status (new, queued, in_progress, waiting_approval, blocked, completed, cancelled)
- priority (low, normal, high, urgent)
- due_at (nullable timestamp)
- created_by (admin or agent identifier; not a login account)
- created_at, updated_at, completed_at

### approvals
- id (UUID, primary key)
- task_id (nullable FK to tasks.id)
- action_type
- summary
- details (JSON)
- status (pending, approved, rejected)
- requested_at
- decided_at
- decision_note

### customers
- id (UUID, primary key)
- display_name
- contact_channels (JSON; protected/encrypted where supported)
- source
- status
- created_at, updated_at

### activity_log
- id (UUID, primary key)
- actor_type (admin, agent, system)
- actor_label
- action
- entity_type
- entity_id
- metadata (JSON; never store passwords, API keys, session cookies, or unnecessary sensitive case content)
- created_at

## Security and implementation rules
1. Keep the existing single-admin authentication. Never create employee or agent login accounts.
2. Keep all work on the sultan-dashboard branch. Do not modify main or the public law-firm homepage.
3. Validate every write on the server; never trust client-provided actor or approval status.
4. Enforce administrator-only access to all dashboard APIs, not only page routes.
5. Keep secrets in deployment environment variables; never commit them.
6. Record approval requests and decisions in the audit log.
7. Store only the minimum customer data needed for the workflow and apply access controls and retention rules.
8. Seed only the three known staff directory entries and six planned agent definitions after the database is connected; do not fabricate customer records or task history.

## Delivery sequence
1. Provision a managed PostgreSQL database and store its connection string as a server-only environment variable.
2. Add schema migrations and a server-side data access layer.
3. Seed the known staff and planned agent directory.
4. Replace dashboard demo arrays with authenticated database reads.
5. Add task and approval write flows with audit logging.
6. Add external integrations only after the core data layer is tested.
