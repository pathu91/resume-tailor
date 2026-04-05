import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "resume-scorer.sqlite");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;

  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");

  _db.exec(`
    CREATE TABLE IF NOT EXISTS work_experiences (
      id          TEXT PRIMARY KEY,
      company     TEXT NOT NULL DEFAULT '',
      role        TEXT NOT NULL DEFAULT '',
      start_date  TEXT NOT NULL DEFAULT '',
      end_date    TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      outcomes    TEXT NOT NULL DEFAULT '',
      created_at  INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS projects (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL DEFAULT '',
      technologies TEXT NOT NULL DEFAULT '',
      start_date  TEXT NOT NULL DEFAULT '',
      end_date    TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      outcomes    TEXT NOT NULL DEFAULT '',
      url         TEXT NOT NULL DEFAULT '',
      created_at  INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS history (
      id            TEXT PRIMARY KEY,
      resume_name   TEXT NOT NULL DEFAULT '',
      job_url       TEXT NOT NULL DEFAULT '',
      tailored_resume TEXT NOT NULL,
      created_at    INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS candidate_profile (
      id          INTEGER PRIMARY KEY DEFAULT 1,
      full_name   TEXT NOT NULL DEFAULT '',
      resume_text TEXT NOT NULL DEFAULT '',
      updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);

  return _db;
}
