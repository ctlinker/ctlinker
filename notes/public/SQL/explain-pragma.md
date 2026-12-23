---
title: SQLite EXPLAIN QUERY PLAN & PRAGMA
description: How to verify index usage, catch full-table scans, and inspect SQLite / Cloudflare D1 databases with EXPLAIN and PRAGMA.
tag:
  - sql
  - sqlite
  - d1
  - performance
---

# EXPLAIN QUERY PLAN & PRAGMA

Having an index in your migration does not mean SQLite is actually using it. `EXPLAIN QUERY PLAN` tells you what the query planner will do, and `PRAGMA` lets you inspect schemas, indexes, and engine settings.

---

## `EXPLAIN QUERY PLAN`

Prefix any query with `EXPLAIN QUERY PLAN` to see its execution strategy without guessing:

```sql
EXPLAIN QUERY PLAN
SELECT id, status, expires_at
FROM bookings
WHERE status = 'unpaid' AND expires_at < 1766188800;
```

### Reading the Output

| Output Keyword | Meaning | Verdict |
| --- | --- | --- |
| `SCAN table` | Full table scan — reads every single row | Red flag on large tables / crons |
| `SEARCH table USING INDEX idx (...)` | Uses a B-tree index lookup, then fetches the row | Good |
| `SEARCH table USING COVERING INDEX idx (...)` | Answers the query purely from the index (no table lookup) | Best |
| `USE TEMP B-TREE FOR ORDER BY` | Sorts results in memory/temp storage instead of index order | Watch out on big result sets |

> Note: `EXPLAIN` (without `QUERY PLAN`) dumps low-level SQLite VM bytecode opcodes. For index debugging, you almost always want `EXPLAIN QUERY PLAN`.

### Example: Fixing a Full-Table Scan

**Before** — composite index missing, so a 5-minute cleanup cron scans the entire table every run:

```sql
EXPLAIN QUERY PLAN
DELETE FROM bookings
WHERE status = 'unpaid' AND expires_at < 1766188800;
-- QUERY PLAN
-- `--SCAN bookings
```

**After** — add a composite index with equality column first (`status`), range column second (`expires_at`):

```sql
CREATE INDEX idx_bookings_status_expires
ON bookings (status, expires_at);

EXPLAIN QUERY PLAN
DELETE FROM bookings
WHERE status = 'unpaid' AND expires_at < 1766188800;
-- QUERY PLAN
-- `--SEARCH bookings USING INDEX idx_bookings_status_expires (status=? AND expires_at<?)
```

### Why SQLite Ignores Your Index

Even when an index exists, these patterns quietly force a `SCAN`:

1. **Wrapping the indexed column in a function**
   - Bad: `WHERE LOWER(email) = 'a@b.com'` or `WHERE strftime('%Y', created_at) = '2026'`
   - Fix: query raw ranges (`created_at >= ... AND created_at < ...`) or create an expression index.
2. **Wrong composite index order (leftmost prefix rule)**
   - An index on `(status, expires_at)` helps `WHERE status = ?` and `WHERE status = ? AND expires_at < ?`, but **not** `WHERE expires_at < ?` alone.
   - Rule of thumb: **equality (`=`) columns first, range (`<`, `>`, `BETWEEN`) column last**.
3. **Leading wildcard in `LIKE`**
   - `LIKE '%abc'` cannot use a standard B-tree index (`LIKE 'abc%'` can, with `COLLATE NOCASE` or `PRAGMA case_sensitive_like` considerations).
4. **Type mismatch**
   - Comparing an `INTEGER` column against a string or vice versa can defeat index affinity.

---

## `PRAGMA` Cheatsheet

### 1. Inspecting Tables & Indexes

Works on both local SQLite and Cloudflare D1:

```sql
-- List all tables
PRAGMA table_list;

-- Columns, types, defaults, and primary key info for a table
PRAGMA table_info(bookings);

-- List all indexes on a table
PRAGMA index_list(bookings);

-- Columns inside a specific index (in order)
PRAGMA index_info(idx_bookings_status_expires);

-- Full index details including key columns + hidden rowid/covering columns
PRAGMA index_xinfo(idx_bookings_status_expires);

-- Inspect foreign keys on a table
PRAGMA foreign_key_list(bookings);
```

### 2. Query Planner Statistics

SQLite uses statistics from `sqlite_stat1` to pick the best index when multiple indexes exist:

```sql
-- Collect table/index cardinality statistics
ANALYZE;

-- Let SQLite automatically run ANALYZE on tables that need it
PRAGMA optimize;
```

### 3. Local SQLite Performance & Safety Pragmas

Useful when running SQLite directly (Node, Bun, Go, Rust, etc.):

```sql
PRAGMA journal_mode = WAL;        -- Allow concurrent readers while writing
PRAGMA synchronous = NORMAL;      -- Fast and safe with WAL mode
PRAGMA foreign_keys = ON;         -- Enforce foreign key constraints (off by default!)
PRAGMA busy_timeout = 5000;       -- Wait 5s instead of immediately throwing SQLITE_BUSY
PRAGMA temp_store = MEMORY;       -- Keep temp B-trees and tables in RAM
PRAGMA cache_size = -64000;       -- 64 MB page cache (negative = KiB)
```

> **Cloudflare D1 note:** D1 manages storage/journaling settings (`journal_mode`, `synchronous`, `cache_size`) for you, so focus on `EXPLAIN QUERY PLAN`, `PRAGMA table_info`, `PRAGMA index_list`, `PRAGMA index_info`, and `PRAGMA optimize` when debugging D1.

---

## Quick Pre-Prod Checklist

1. Run `EXPLAIN QUERY PLAN` on every cron query, analytics write/read, and admin dashboard query.
2. Eliminate every unexpected `SCAN` on tables that grow over time.
3. Verify composite index column order with `PRAGMA index_info(...)`.
4. Run `PRAGMA optimize` after large migrations or data backfills.
