-- Run this once in pgAdmin 4 (Query Tool) while connected to the server.
-- Step 1: create the database (run this alone, connected to "postgres"):
--   CREATE DATABASE inventory_db;
-- Step 2: the app creates the table itself, but this is the same thing:
CREATE TABLE IF NOT EXISTS app_state (
    key        VARCHAR(50) PRIMARY KEY,
    value      JSONB NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT now()
);
