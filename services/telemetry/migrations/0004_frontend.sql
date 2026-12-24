-- --frontend is new, so every existing row is a Next.js scaffold.
ALTER TABLE runs ADD COLUMN frontend TEXT NOT NULL DEFAULT 'next';
