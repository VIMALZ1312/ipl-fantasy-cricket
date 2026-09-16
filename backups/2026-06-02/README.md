# App and production data backup

Database snapshot: 2026-06-02 00:11:54 UTC. This is an existing backup, not a new production export.

- ipl-fantasy-cricket-source.tar.gz: 315 source/configuration/asset files.
- ipl-fantasy-cricket-PRODUCTION-db-backup.tar.gz: JSON database export and SQL restore file; 670 app records and 8 user accounts, including password hashes. Includes archived history, season standings, leagues, teams, and scores.

Keep this repository private. Password hashes and private user data are sensitive.

## Restore overview

Extract the source archive and install dependencies with pnpm. Extract the database archive and review the SQL restore file before importing into a separate PostgreSQL database; do not run it blindly against an existing database. Configure required environment secrets/API keys separately, then build and start the app with its supplied configuration. Secrets and active login sessions are not included; users must sign in again. These files have not been tested in a full restoration.

## SHA-256 checksums

`d1b1422d72a5911f20a98db09d2f5615f1d5957696fb0a15a389e64da4e0f3d1`  ipl-fantasy-cricket-source.tar.gz

`9cfbe77a06a44d14b231f10a8b4abf42421a1d7ec95ceea773e22a64a8373f6b`  ipl-fantasy-cricket-PRODUCTION-db-backup.tar.gz
