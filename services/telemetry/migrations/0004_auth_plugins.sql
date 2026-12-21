-- --auth-plugins is new, so every existing row is a run that could not have chosen one.
ALTER TABLE runs ADD COLUMN auth_organization INTEGER NOT NULL DEFAULT 0;
ALTER TABLE runs ADD COLUMN auth_admin INTEGER NOT NULL DEFAULT 0;
