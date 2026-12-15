# Database Safety Report

## Isolation controls

- No production connection string was read or used.
- The existing local TLMS database and its volumes were not connected to the security test stack.
- A dedicated Docker network `tlms-security-net` was created.
- A dedicated Docker volume `tlms-security-postgres` was created.
- A dedicated PostgreSQL database `tlms_security_test` and user `tlms_security` were used.
- The backend used `APP_ENV=test` and connected only to host alias `security-db` on the dedicated network.
- `RUN_SCHEDULER=false`.
- `AUTO_CREATE_SCHEMA=false`.
- Research pilot automatic setup, backup, and smoke flags were disabled.
- S4H and LHU URLs were set to a non-listening loopback endpoint.
- AI keys were empty.
- Zalo integration was disabled/read-only.

## Migration statement

No migration was run against production or the existing local database. Alembic ran only inside the newly created, empty test database so the test application could start. The resulting isolated schema head was `038_daily_quest_multiple_choice`.

No scheduler-start entries were found in the isolated backend logs.

## Data mutation statement

Only disposable test data was written: one local candidate account, authentication timestamps, seeded test questions, and normal test records. No real user, research, adaptive assessment, schedule, XP, or audit-history data was read or changed.

Database safety status: **PASS**.
