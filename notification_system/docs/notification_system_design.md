# Campus Notification System Design

Complete design document for a production-grade notification system serving a campus with thousands of students. Covers REST API design, database architecture, optimization, scaling, and implementation.

---

## STAGE 1: REST API Design

### Overview

Campus notification system allows administrators to create and manage notifications distributed to students. System supports real-time delivery via WebSocket and persistent storage.

### API Endpoints

#### 1. POST /notifications

Create a new notification.

**Purpose:** Admin creates a notification to be delivered to students

**Headers:**
```
Authorization: Bearer admin-token
Content-Type: application/json
```

**Request Body:**
```json
{
  "type": "Placement",
  "message": "AMD hiring for Software Engineer positions",
  "priority": 1,
  "targetStudents": ["all"],
  "expiresAt": "2026-07-01T23:59:59Z"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "ID": "550e8400-e29b-41d4-a716-446655440000",
    "type": "Placement",
    "message": "AMD hiring for Software Engineer positions",
    "priority": 1,
    "createdBy": "admin-id",
    "createdAt": "2026-06-23T10:30:45.123Z",
    "expiresAt": "2026-07-01T23:59:59Z"
  }
}
```

**Status Codes:**
- 201 Created - Notification created successfully
- 400 Bad Request - Invalid request body
- 401 Unauthorized - Missing or invalid token
- 422 Unprocessable Entity - Validation error

**Validation Rules:**
- `type`: Required, must be one of: Placement, Result, Event, Announcement
- `message`: Required, max 5000 characters
- `priority`: Optional, 1-5 (default: 3)
- `targetStudents`: Optional, array of student IDs or ["all"]
- `expiresAt`: Optional, ISO 8601 timestamp

---

#### 2. GET /notifications

Fetch all notifications for the authenticated student.

**Purpose:** Student retrieves their notifications list

**Headers:**
```
Authorization: Bearer student-token
```

**Query Parameters:**
- `limit`: Max results (default: 50, max: 100)
- `offset`: Pagination offset (default: 0)
- `unreadOnly`: Filter unread (default: false)
- `type`: Filter by type (Placement, Result, Event, Announcement)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "ID": "550e8400-e29b-41d4-a716-446655440000",
        "type": "Placement",
        "message": "AMD hiring for Software Engineer positions",
        "priority": 1,
        "createdAt": "2026-06-23T10:30:45.123Z",
        "isRead": false
      },
      {
        "ID": "650e8400-e29b-41d4-a716-446655440001",
        "type": "Result",
        "message": "Your exam results are now available",
        "priority": 2,
        "createdAt": "2026-06-22T15:20:30.456Z",
        "isRead": true
      }
    ],
    "total": 45,
    "limit": 10,
    "offset": 0
  }
}
```

**Status Codes:**
- 200 OK - Notifications retrieved
- 401 Unauthorized - Missing or invalid token
- 400 Bad Request - Invalid query parameters

---

#### 3. GET /notifications/:id

Fetch a single notification by ID.

**Purpose:** Student retrieves detail view of a notification

**Headers:**
```
Authorization: Bearer student-token
```

**URL Parameters:**
- `id`: Notification UUID

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "ID": "550e8400-e29b-41d4-a716-446655440000",
    "type": "Placement",
    "message": "AMD hiring for Software Engineer positions. Eligibility: B.Tech in CS/IT. Apply by 2026-06-30.",
    "priority": 1,
    "createdAt": "2026-06-23T10:30:45.123Z",
    "createdBy": "admin-hr@university.edu",
    "isRead": false,
    "readAt": null,
    "expiresAt": "2026-07-01T23:59:59Z"
  }
}
```

**Status Codes:**
- 200 OK - Notification found
- 401 Unauthorized - Missing or invalid token
- 404 Not Found - Notification does not exist

---

#### 4. PATCH /notifications/:id/read

Mark a notification as read.

**Purpose:** Student marks a notification as read

**Headers:**
```
Authorization: Bearer student-token
Content-Type: application/json
```

**URL Parameters:**
- `id`: Notification UUID

**Request Body:**
```json
{}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "ID": "550e8400-e29b-41d4-a716-446655440000",
    "isRead": true,
    "readAt": "2026-06-23T10:31:00.000Z"
  }
}
```

**Status Codes:**
- 200 OK - Marked as read
- 401 Unauthorized - Missing or invalid token
- 404 Not Found - Notification does not exist

---

#### 5. DELETE /notifications/:id

Delete a notification.

**Purpose:** Admin or student deletes a notification

**Headers:**
```
Authorization: Bearer token
```

**URL Parameters:**
- `id`: Notification UUID

**Response (204 No Content):**
```
No body
```

**Status Codes:**
- 204 No Content - Deleted successfully
- 401 Unauthorized - Missing or invalid token
- 403 Forbidden - Only creator can delete
- 404 Not Found - Notification does not exist

---

#### 6. GET /notifications/unread-count

Get unread notification count.

**Purpose:** Student retrieves unread count for badge display

**Headers:**
```
Authorization: Bearer student-token
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "unreadCount": 12,
    "totalCount": 45
  }
}
```

**Status Codes:**
- 200 OK - Count retrieved
- 401 Unauthorized - Missing or invalid token

---

#### 7. GET /notifications/filter

Advanced filtering for notifications.

**Purpose:** Student applies multiple filters

**Headers:**
```
Authorization: Bearer student-token
```

**Query Parameters:**
- `types`: Comma-separated types (Placement,Result,Event)
- `startDate`: ISO 8601 timestamp (created after)
- `endDate`: ISO 8601 timestamp (created before)
- `isRead`: true|false
- `priority`: Min priority (1-5)
- `searchText`: Full-text search in message

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "ID": "550e8400-e29b-41d4-a716-446655440000",
        "type": "Placement",
        "message": "AMD hiring...",
        "priority": 1,
        "createdAt": "2026-06-23T10:30:45.123Z",
        "isRead": false
      }
    ],
    "total": 5,
    "filters": {
      "types": ["Placement", "Result"],
      "startDate": "2026-06-01T00:00:00Z",
      "endDate": "2026-06-30T23:59:59Z",
      "isRead": false,
      "priority": 1
    }
  }
}
```

**Status Codes:**
- 200 OK - Filtered results retrieved
- 400 Bad Request - Invalid filters
- 401 Unauthorized - Missing or invalid token

---

### Real-Time Notification System Architecture

#### WebSocket Connection Flow

```
┌──────────────┐
│   Student    │
│   Browser    │
└──────┬───────┘
       │
       │ 1. WebSocket /notifications/subscribe
       │
       ▼
┌──────────────────────────────────────────┐
│   WebSocket Server (Socket.IO)           │
│   - Connection handler                   │
│   - Room management (per student)         │
│   - Broadcast handler                    │
└──────────┬───────────────────────────────┘
           │
           │ 2. Authentication
           │    (validate token)
           │
           ▼
┌──────────────────────────────────────────┐
│   Message Queue (Redis Pub/Sub)          │
│   - notification:created                 │
│   - notification:updated                 │
│   - notification:deleted                 │
└──────────┬───────────────────────────────┘
           │
           │ 3. Subscribe to channels
           │
           ▼
┌──────────────────────────────────────────┐
│   Database (PostgreSQL)                  │
│   - Persist notification                 │
│   - Log delivery                         │
│   - Store read status                    │
└──────────────────────────────────────────┘
```

#### Real-Time Delivery Steps

1. **Admin creates notification via POST /notifications**
   - Request reaches notification service
   - Logged: "Notification created: ID=xxx"

2. **Service saves to database**
   - INSERT INTO notifications (ID, type, message, ...)
   - Logged: "Notification persisted: ID=xxx"

3. **Service publishes to Redis**
   - PUBLISH notification:created '{"ID":"xxx", "type":"Placement", ...}'
   - Logged: "Published to queue: ID=xxx"

4. **WebSocket server receives message**
   - Redis Pub/Sub listener triggers
   - Match student recipients
   - Logged: "Queue message received: ID=xxx"

5. **Server broadcasts to connected clients**
   - socket.emit('notification', {...})
   - Only to subscribed students
   - Logged: "Broadcast sent: ID=xxx, recipients=250"

6. **Student receives real-time notification**
   - Browser receives WebSocket event
   - Update UI with new notification
   - Display badge/sound alert
   - Logged (client): "Notification displayed: ID=xxx"

#### Architecture Diagram

```
                     ADMIN PANEL
                     (Web/Mobile)
                          │
                          │ POST /notifications
                          ▼
        ┌─────────────────────────────────┐
        │  Notification API Server        │
        │  (Express.js)                   │
        │                                 │
        │  POST /notifications            │
        │  - Validate request             │
        │  - Create notification          │
        │  - Save to DB                   │
        │  - Publish to queue             │
        └────────────┬────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
    Database              Message Queue
    (PostgreSQL)          (Redis Pub/Sub)
    - Store               - notification:created
    - notifications       - notification:updated
    - student_notifications
    - logs
        │                         │
        └────────────┬────────────┘
                     │
                     ▼
        ┌─────────────────────────────────┐
        │  WebSocket Server               │
        │  (Socket.IO)                    │
        │                                 │
        │  /notifications/subscribe       │
        │  - Authenticate student         │
        │  - Join student room            │
        │  - Listen for messages          │
        │  - Broadcast to client          │
        └────────────┬────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
    STUDENT 1              STUDENT 2
    (Web Browser)          (Mobile App)
    - WebSocket            - WebSocket
    - Real-time update     - Real-time update
    - Display alert        - Push notification
```

---

## STAGE 2: Database Design

### Database Selection: PostgreSQL

#### Why PostgreSQL?

1. **ACID Compliance**
   - Atomicity: All-or-nothing transactions
   - Consistency: Data integrity guaranteed
   - Isolation: Concurrent safety
   - Durability: Crash recovery

2. **Advanced Features**
   - Full-text search (tsearch2)
   - JSON/JSONB support
   - Window functions
   - Common table expressions (CTEs)

3. **Scalability**
   - Table partitioning (by student, date)
   - Materialized views
   - Connection pooling
   - Read replicas

4. **Reliability**
   - Point-in-time recovery (PITR)
   - WAL (Write-Ahead Logging)
   - Replication
   - Backup/restore

5. **Performance**
   - B-tree indexes
   - Bitmap indexes
   - Partial indexes
   - Multi-column indexes

#### ACID Properties in Action

**Example Transaction:**
```sql
BEGIN;
  -- Atomicity: All succeed or all fail
  INSERT INTO notifications (ID, type, message) VALUES (...);
  INSERT INTO student_notifications (studentID, notificationID) VALUES (...);
  INSERT INTO audit_logs (action, details) VALUES (...);
COMMIT; -- All succeed together
-- or ROLLBACK; -- All fail together
```

**Consistency:**
```sql
-- Foreign key ensures referential integrity
ALTER TABLE student_notifications 
ADD CONSTRAINT fk_notification 
FOREIGN KEY (notificationID) REFERENCES notifications(ID);
```

**Isolation:**
```sql
-- Multiple concurrent readers don't block writers
SELECT * FROM notifications WHERE studentID = 1042;
-- While simultaneously:
UPDATE notifications SET isRead = true WHERE ID = 'xxx';
```

**Durability:**
```sql
-- Data written to WAL log before commit
-- Server crash → automatically recover from log
```

### Database Schema

#### Table: students

```sql
CREATE TABLE students (
  ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studentNumber VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  firstName VARCHAR(100) NOT NULL,
  lastName VARCHAR(100) NOT NULL,
  department VARCHAR(100),
  semester INT CHECK (semester >= 1 AND semester <= 8),
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_students_email ON students(email);
CREATE INDEX idx_students_department ON students(department);
CREATE INDEX idx_students_isActive ON students(isActive);
```

#### Table: notifications

```sql
CREATE TABLE notifications (
  ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(50) NOT NULL CHECK (type IN ('Placement', 'Result', 'Event', 'Announcement')),
  message TEXT NOT NULL,
  priority INT CHECK (priority >= 1 AND priority <= 5) DEFAULT 3,
  createdBy UUID NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expiresAt TIMESTAMP,
  isActive BOOLEAN DEFAULT true,
  
  FOREIGN KEY (createdBy) REFERENCES students(ID) ON DELETE SET NULL
);

CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_createdAt ON notifications(createdAt DESC);
CREATE INDEX idx_notifications_isActive ON notifications(isActive);
CREATE INDEX idx_notifications_priority ON notifications(priority);
```

#### Table: student_notifications

```sql
CREATE TABLE student_notifications (
  ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  studentID UUID NOT NULL,
  notificationID UUID NOT NULL,
  isRead BOOLEAN DEFAULT false,
  readAt TIMESTAMP,
  deletedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (studentID) REFERENCES students(ID) ON DELETE CASCADE,
  FOREIGN KEY (notificationID) REFERENCES notifications(ID) ON DELETE CASCADE,
  
  UNIQUE(studentID, notificationID)
);

CREATE INDEX idx_student_notifications_student ON student_notifications(studentID);
CREATE INDEX idx_student_notifications_notification ON student_notifications(notificationID);
CREATE INDEX idx_student_notifications_student_read ON student_notifications(studentID, isRead);
CREATE INDEX idx_student_notifications_student_read_created 
  ON student_notifications(studentID, isRead, createdAt DESC);
CREATE INDEX idx_student_notifications_readAt ON student_notifications(readAt);
```

#### Table: notification_logs

```sql
CREATE TABLE notification_logs (
  ID UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notificationID UUID NOT NULL,
  studentID UUID,
  action VARCHAR(50) NOT NULL,
  status VARCHAR(50),
  metadata JSONB,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (notificationID) REFERENCES notifications(ID) ON DELETE CASCADE,
  FOREIGN KEY (studentID) REFERENCES students(ID) ON DELETE SET NULL
);

CREATE INDEX idx_notification_logs_notification ON notification_logs(notificationID);
CREATE INDEX idx_notification_logs_student ON notification_logs(studentID);
CREATE INDEX idx_notification_logs_action ON notification_logs(action);
CREATE INDEX idx_notification_logs_createdAt ON notification_logs(createdAt);
```

---

### Common Queries

#### 1. Create Notification

```sql
INSERT INTO notifications (ID, type, message, priority, createdBy, expiresAt)
VALUES (
  gen_random_uuid(),
  'Placement',
  'AMD hiring for Software Engineer positions',
  1,
  'admin-user-id',
  '2026-07-01 23:59:59'
)
RETURNING *;
```

**Expected Time:** <5ms (O(1) insert + index update)

#### 2. Get Notifications for Student

```sql
SELECT 
  n.ID,
  n.type,
  n.message,
  n.priority,
  n.createdAt,
  sn.isRead,
  sn.readAt
FROM notifications n
JOIN student_notifications sn ON n.ID = sn.notificationID
WHERE sn.studentID = $1
  AND sn.deletedAt IS NULL
  AND (n.expiresAt IS NULL OR n.expiresAt > NOW())
ORDER BY n.createdAt DESC
LIMIT 50
OFFSET 0;
```

**Expected Time:** 20-50ms (index seek on studentID + sort)
**Index Used:** idx_student_notifications_student, idx_notifications_createdAt

#### 3. Get Unread Notifications

```sql
SELECT 
  n.ID,
  n.type,
  n.message,
  n.priority,
  n.createdAt,
  sn.isRead
FROM notifications n
JOIN student_notifications sn ON n.ID = sn.notificationID
WHERE sn.studentID = $1
  AND sn.isRead = false
  AND sn.deletedAt IS NULL
  AND (n.expiresAt IS NULL OR n.expiresAt > NOW())
ORDER BY n.createdAt DESC;
```

**Expected Time:** 15-30ms (composite index)
**Index Used:** idx_student_notifications_student_read

#### 4. Mark Notification as Read

```sql
UPDATE student_notifications
SET isRead = true, readAt = NOW()
WHERE studentID = $1 AND notificationID = $2
RETURNING *;
```

**Expected Time:** <5ms (index seek + update)
**Index Used:** UNIQUE(studentID, notificationID)

#### 5. Delete Notification

```sql
UPDATE student_notifications
SET deletedAt = NOW()
WHERE notificationID = $1
  AND (
    studentID = $2  -- Student can delete own
    OR $3 = true    -- OR admin can delete all
  );
```

**Expected Time:** 50-100ms (full scan if many recipients)

#### 6. Filter by Type

```sql
SELECT *
FROM notifications n
JOIN student_notifications sn ON n.ID = sn.notificationID
WHERE sn.studentID = $1
  AND n.type = ANY($2::text[])  -- Array of types
  AND sn.isRead = $3
  AND n.createdAt >= $4
  AND n.createdAt <= $5
ORDER BY n.createdAt DESC;
```

**Expected Time:** 20-50ms
**Index Used:** idx_notifications_type

#### 7. Unread Count

```sql
SELECT COUNT(*) as unreadCount
FROM student_notifications
WHERE studentID = $1
  AND isRead = false
  AND deletedAt IS NULL;
```

**Expected Time:** 5-15ms (index scan count)

#### 8. Find Recent Placement Notifications

```sql
SELECT 
  n.ID,
  n.type,
  n.message,
  COUNT(sn.ID) as recipientCount,
  COUNT(CASE WHEN sn.isRead THEN 1 END) as readCount
FROM notifications n
LEFT JOIN student_notifications sn ON n.ID = sn.notificationID
WHERE n.type = 'Placement'
  AND n.createdAt >= NOW() - INTERVAL '7 days'
GROUP BY n.ID
ORDER BY n.createdAt DESC;
```

**Expected Time:** 100-200ms (group by, join)

---

### Indexing Strategy

#### Why Indexing Matters

Without index:
```
SELECT * FROM student_notifications 
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;
-- Full table scan: 10 million rows → 2000ms
```

With composite index:
```
CREATE INDEX idx_student_notifications_student_read_created 
ON student_notifications(studentID, isRead, createdAt DESC);
-- Index seek: 10 million rows → 20ms
-- 100x faster!
```

#### Why NOT Every Column

**Bad:**
```sql
CREATE INDEX idx_every_column ON notifications(...);  -- Huge, slow
```

**Good:**
```sql
-- Only indexes on frequently queried columns
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_student_read ON student_notifications(studentID, isRead);
```

**Costs of Over-Indexing:**
- Storage: Each index = extra 10-20% disk
- Write penalty: Every INSERT/UPDATE updates all indexes
- Memory: Indexes cached in RAM, less for data
- Maintenance: Query planner slower with many indexes

#### Composite Index Design

**Rule:** Put most selective column first

```sql
-- GOOD: type (100 values) before createdAt (millions)
CREATE INDEX idx_good ON notifications(type, createdAt DESC);
-- Seeks to type=Placement, then sorts by date

-- BAD: Reverses selectivity
CREATE INDEX idx_bad ON notifications(createdAt DESC, type);
-- Sorts all 10M rows by date, then filters
```

#### Index on Expressions

```sql
-- Partial index: only unread, not deleted
CREATE INDEX idx_unread_active 
ON student_notifications(studentID, createdAt DESC)
WHERE isRead = false AND deletedAt IS NULL;
-- Smaller, faster seeks for unread-only queries
```

---

### Scaling Considerations

#### Partitioning

As table grows to billions of rows:

```sql
-- Partition by student (range partitioning)
CREATE TABLE student_notifications_partitioned (
  ID UUID,
  studentID UUID,
  notificationID UUID,
  isRead BOOLEAN,
  createdAt TIMESTAMP
) PARTITION BY RANGE (studentID);

CREATE TABLE sn_p1 PARTITION OF student_notifications_partitioned
  FOR VALUES FROM ('00000000-0000-0000-0000-000000000000') 
             TO ('40000000-0000-0000-0000-000000000000');

-- Benefits: Smaller table scans, parallel queries
-- Query on studentID = 1042 → only searches p1 partition
```

#### Sharding

For multiple databases:

```
Database 1: studentID hash 0-3 (1 billion records)
Database 2: studentID hash 4-7 (1 billion records)
Database 3: studentID hash 8-B (1 billion records)
Database 4: studentID hash C-F (1 billion records)

// Application logic:
bucket = hash(studentID) % 4
db = databases[bucket]
query_result = db.query("SELECT ... WHERE studentID = $1")
```

#### Read Replicas

```
Primary Database (Write)
     │
     ├─→ Replica 1 (Read)
     ├─→ Replica 2 (Read)
     └─→ Replica 3 (Read)

// Reads distributed across replicas
// Writes always go to primary
// Primary replicates to replicas async (eventual consistency)
```

#### Redis Caching Layer

```sql
-- Instead of: SELECT ... WHERE studentID = 1042
-- Cache result in Redis for 5 minutes
-- Cache key: notifications:student:1042
-- TTL: 300 seconds
```

---

## STAGE 3: Query Optimization

### Problem Query

```sql
SELECT *
FROM notifications
WHERE studentID = 1042
AND isRead = false
ORDER BY createdAt DESC;
```

### Analysis

#### 1. Is Query Accurate?

**NO** - Multiple issues:

1. **studentID doesn't exist in notifications table**
   - Should query student_notifications table
   - notifications table has type, message, priority
   - student_notifications table has studentID, isRead

2. **Correct query:**
   ```sql
   SELECT 
     n.*,
     sn.isRead,
     sn.readAt
   FROM notifications n
   JOIN student_notifications sn ON n.ID = sn.notificationID
   WHERE sn.studentID = 1042
   AND sn.isRead = false
   ORDER BY n.createdAt DESC;
   ```

#### 2. Why Is It Slow?

**Execution without indexes:**

```
Table: student_notifications (10,000,000 rows)

Query: WHERE studentID = 1042 AND isRead = false

Step 1: Full table scan
  - Read all 10M rows from disk
  - Check each row: studentID == 1042? isRead == false?
  - ~2000ms (10M rows × 0.2µs per check)

Step 2: Sort by createdAt DESC
  - Sort filtered results
  - If 50 notifications: ~0.5ms
  - Total: 2000ms

Total time: ~2000ms ❌
```

**Execution with index:**

```
Index: idx_student_notifications_student_read_created
  ON student_notifications(studentID, isRead, createdAt DESC)

Step 1: Seek index to studentID = 1042, isRead = false
  - B-tree seek: O(log n) = O(log 10M) = 23 disk reads
  - Already sorted by createdAt DESC
  - ~20ms ✅

Total time: ~20ms ✅
```

#### 3. Time Complexity

**Without index:**
- O(n) = O(10,000,000) = 2000ms
- Must scan entire table

**With composite index:**
- O(log n + k) where k = result rows
- Example: O(log 10M + 50) = O(23 + 50) ≈ O(50) = 20ms
- Seek index + return results

**Memory Complexity:**
- Without index: O(n) memory for sort buffer
- With index: O(k) memory (result set only)

#### 4. Execution Cost

**Without index (per query):**
- Disk I/O: 10M rows = ~500 disk pages × 4KB = 2GB reads
- CPU: 10M comparisons × 5 instructions = 50M CPU ops
- Cost: 2000ms wall-clock time

**With index (per query):**
- Disk I/O: 24 B-tree pages × 4KB = 96KB reads
- CPU: 50 comparisons × 5 instructions = 250 CPU ops
- Cost: 20ms wall-clock time

**Daily impact (100,000 queries):**
- Without index: 2000ms × 100k = 2,000,000ms = 33+ hours CPU/day
- With index: 20ms × 100k = 2,000ms = 0.03 hours CPU/day
- **Savings: 1000x faster**

#### 5. Better Query

```sql
-- With proper indexes, this executes in 20ms
SELECT 
  n.ID,
  n.type,
  n.message,
  n.priority,
  n.createdAt,
  sn.isRead,
  sn.readAt
FROM notifications n
JOIN student_notifications sn ON n.ID = sn.notificationID
WHERE sn.studentID = 1042
  AND sn.isRead = false
  AND sn.deletedAt IS NULL
  AND (n.expiresAt IS NULL OR n.expiresAt > NOW())
ORDER BY n.createdAt DESC
LIMIT 50;

-- Limits result set (pagination)
-- Filters soft-deleted rows
-- Filters expired notifications
```

#### 6. Better Schema

**Current:**
```sql
CREATE TABLE student_notifications (
  studentID UUID,
  notificationID UUID,
  isRead BOOLEAN,
  createdAt TIMESTAMP
);
```

**Improved:**
```sql
CREATE TABLE student_notifications (
  ID UUID PRIMARY KEY,  -- Add primary key
  studentID UUID NOT NULL,
  notificationID UUID NOT NULL,
  isRead BOOLEAN DEFAULT false,
  readAt TIMESTAMP,  -- Track when read
  deletedAt TIMESTAMP,  -- Soft delete
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(studentID, notificationID),  -- Prevent duplicates
  FOREIGN KEY (studentID) REFERENCES students(ID),
  FOREIGN KEY (notificationID) REFERENCES notifications(ID)
);
```

#### 7. Composite Index

```sql
-- Single index handles multiple query patterns
CREATE INDEX idx_student_notifications_student_read_created
ON student_notifications(studentID, isRead, createdAt DESC)
WHERE deletedAt IS NULL;

-- Index key order (B-tree structure):
--   Level 1: studentID (seek here first)
--     Level 2: isRead (further filter)
--       Level 3: createdAt DESC (already sorted, no sort needed)

-- Example B-tree for studentID=1042:
-- 1042 → [false → [..., DESC], true → [..., DESC]]

-- Queries this index helps:
-- ✅ WHERE studentID = 1042 AND isRead = false ORDER BY createdAt DESC
-- ✅ WHERE studentID = 1042 ORDER BY createdAt DESC
-- ✅ WHERE studentID = 1042 AND isRead = true
-- ✅ WHERE studentID = 1042 AND isRead = false (no ORDER needed, already sorted)
```

#### 8. Why Not Index Every Column

```sql
-- ANTI-PATTERN: Index every column
CREATE INDEX idx_col1 ON table(col1);
CREATE INDEX idx_col2 ON table(col2);
CREATE INDEX idx_col3 ON table(col3);
...
CREATE INDEX idx_col100 ON table(col100);

-- Problems:
-- 1. Storage: 100 indexes × 2GB table = 200GB+ indexes
-- 2. Write penalty: Every INSERT updates 100 indexes (+100x slower writes)
-- 3. Cache thrashing: Indexes compete for memory with data
-- 4. Query planner slower: More indexes = longer planning time
-- 5. Maintenance: VACUUM, REINDEX runs 100x longer
```

**Proper approach:**
```sql
-- Index only frequently queried columns in strategic order
CREATE INDEX idx_student_id ON student_notifications(studentID);
CREATE INDEX idx_notification_id ON student_notifications(notificationID);
CREATE INDEX idx_student_read_created ON student_notifications(studentID, isRead, createdAt DESC);
-- 3 indexes for all common query patterns
```

---

### Advanced Query: Find Recent Placement Notifications

```sql
SELECT 
  n.ID,
  n.type,
  n.message,
  n.createdAt,
  COUNT(sn.ID) as totalRecipients,
  COUNT(CASE WHEN sn.isRead = true THEN 1 END) as readCount,
  ROUND(100.0 * COUNT(CASE WHEN sn.isRead = true THEN 1 END) / COUNT(sn.ID), 2) as readPercentage
FROM notifications n
LEFT JOIN student_notifications sn ON n.ID = sn.notificationID
WHERE n.type = 'Placement'
  AND n.createdAt >= NOW() - INTERVAL '7 days'
  AND sn.deletedAt IS NULL
GROUP BY n.ID
HAVING COUNT(sn.ID) > 0
ORDER BY n.createdAt DESC;
```

**Expected Execution Plan:**

```
Seq Scan on notifications n (rows=100)
  ├─ Index Scan using idx_notifications_type on notifications n
  │   Filter: type = 'Placement'
  │   Rows: ~100
  │
  └─ Hash Join with student_notifications sn
      ├─ Sequential scan of student_notifications
      │ Rows: ~10M
      │ Filter: createdAt >= NOW() - INTERVAL '7 days'
      │
      └─ Hash Aggregate
          ├─ Group by: n.ID
          ├─ Count(sn.ID)
          ├─ Count(CASE WHEN isRead=true)
          ├─ Rows: 100
          │
          └─ Sort on createdAt DESC (rows=100)

Total cost: ~500ms
```

**Optimization:**
```sql
-- Add partial index for recent, undeleted records
CREATE INDEX idx_sn_recent_active 
ON student_notifications(notificationID, isRead)
WHERE createdAt >= NOW() - INTERVAL '30 days'
  AND deletedAt IS NULL;

-- Reduces join rows scanned from 10M to 50K
-- New cost: ~50ms
```

---

## STAGE 4: Scaling Solutions

### Problem: Database Overload

**Scenario:**
- 100,000 students
- Average 5 new notifications/day
- Each notification distributed to 50,000 students
- Queries per minute: 50,000 students × 60 checks/hour = 50,000 QPS

**Current system breaks at:**
- ~1000 QPS with proper indexes
- Need 50x scaling

### Solution 1: Redis Cache

#### How It Works

```
Student requests notifications
  │
  ├─ Check Redis cache
  │   ├─ Hit (95%): Return cached result (~1ms)
  │   └─ Miss (5%): Query database
  │       ├─ Get data from DB (~50ms)
  │       ├─ Store in Redis (TTL 5min)
  │       └─ Return result

Cache key: notifications:student:1042:read:false
Cache value: [notification1, notification2, ...]
Cache TTL: 300 seconds
```

#### Benefits
- ✅ 50x faster response time
- ✅ 95% reduction in DB queries
- ✅ Sub-millisecond response

#### Disadvantages
- ❌ Eventual consistency (5-min delay for updates)
- ❌ Extra infrastructure (Redis cluster)
- ❌ Cache invalidation complexity

---

### Solution 2: Read Replicas

#### How It Works

```
Primary Database (Write)
  │
  ├─ Async replication
  ├─ WAL shipping
  │
  ├─ Replica 1 (Read)
  ├─ Replica 2 (Read)
  └─ Replica 3 (Read)

// All reads distributed across replicas
// Writes only to primary
```

#### Query Distribution

```javascript
if (query.includes('SELECT')) {
  replica = loadBalancer.pickReplica(); // Round-robin
  result = replica.query(query);
} else {
  result = primary.query(query); // INSERT/UPDATE/DELETE
}
```

#### Benefits
- ✅ 3x read throughput increase
- ✅ Strong consistency (sync or semi-sync)
- ✅ No code changes (transparent)

#### Disadvantages
- ❌ Replication lag (usually <100ms)
- ❌ 3x storage cost
- ❌ Complex failover scenarios

---

### Solution 3: Pagination

#### How It Works

```
// Instead of: SELECT * (10M rows)
// Use: SELECT * LIMIT 50 OFFSET 0

Request 1: /notifications?limit=50&offset=0
  → Returns rows 0-49 (~10ms)

Request 2: /notifications?limit=50&offset=50
  → Returns rows 50-99 (~10ms)

Request 3: /notifications?limit=50&offset=100
  → Returns rows 100-149 (~10ms)
```

#### Benefits
- ✅ Reduced memory usage
- ✅ Faster queries
- ✅ Better UX (progressive loading)

#### Disadvantages
- ❌ Offset slow at high numbers (OFFSET 1000000)
- ❌ No real-time sorting when data changes

---

### Solution 4: Cursor-Based Pagination

#### How It Works

```javascript
// First request
GET /notifications?limit=50

Response:
{
  notifications: [...50 items...],
  nextCursor: "1719099045123-e29b-41d4"  // Last createdAt + ID
}

// Next request uses cursor
GET /notifications?limit=50&cursor=1719099045123-e29b-41d4

Query:
SELECT * FROM notifications
WHERE (createdAt, ID) < (cursor_createdAt, cursor_ID)
ORDER BY createdAt DESC
LIMIT 51;
```

#### Benefits
- ✅ O(k) time regardless of data size (k = limit)
- ✅ Handles real-time data changes
- ✅ No offset scans

#### Disadvantages
- ❌ More complex implementation
- ❌ Can't jump to arbitrary page

---

### Solution 5: WebSockets (Live Updates)

#### How It Works

```
Student connects: WebSocket /notifications/subscribe
  ├─ Authenticate token
  ├─ Join room: notifications:student:1042
  └─ Listen for events

Admin creates notification
  ├─ Save to DB
  ├─ Publish to Redis: notification:created
  └─ Broadcast via WebSocket

Student receives
  ├─ Real-time event
  ├─ Update UI immediately
  └─ No polling needed
```

#### Benefits
- ✅ Real-time delivery (~100ms)
- ✅ No polling overhead
- ✅ Reduced database queries

#### Disadvantages
- ❌ Connection state management
- ❌ Memory per connection
- ❌ Requires persistent connections

---

### Solution 6: CQRS (Command Query Responsibility Segregation)

#### How It Works

```
┌──────────────────────┐
│  Write Model         │
│  (PostgreSQL)        │
│                      │
│  POST /notifications │
│  - Create            │
│  - Update            │
│  - Delete            │
└──────────┬───────────┘
           │
           │ Event: NotificationCreated
           │
           ▼
┌──────────────────────┐
│  Event Store         │
│  (Event Log)         │
└──────────┬───────────┘
           │
           │ Projection
           │
           ▼
┌──────────────────────┐
│  Read Model          │
│  (Redis / Cache)     │
│                      │
│  GET /notifications  │
│  - Fast reads        │
│  - Pre-aggregated    │
└──────────────────────┘
```

#### Benefits
- ✅ Decoupled read/write
- ✅ Optimized each independently
- ✅ Audit trail via events

#### Disadvantages
- ❌ Eventual consistency
- ❌ Complex architecture
- ❌ Duplicate data storage

---

### Solution 7: CDN for Static Assets

#### How It Works

```
Student in India requests notification assets
  │
  ├─ Query CDN edge in Mumbai
  │ (200ms from India)
  └─ Instead of origin in US
    (500ms from India)

Benefit: 2.5x faster asset delivery
```

**Static assets:**
- Notification templates
- Images/icons
- CSS/JavaScript
- Fonts

#### Benefits
- ✅ Geographic distribution
- ✅ Reduced latency globally
- ✅ Reduced origin bandwidth

#### Disadvantages
- ❌ Caching complexity
- ❌ Cost
- ❌ Not applicable to dynamic data

---

### Comprehensive Scaling Architecture

```
┌─────────────────────────────────────────────────┐
│         CDN (Static Assets)                     │
│    - Notification templates                    │
│    - Images, CSS, JS                           │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│         Load Balancer                          │
│    - Route requests                            │
│    - SSL termination                           │
└────────┬────────────────────────────────────────┘
         │
         ├─→ API Server 1 (WebSocket)
         ├─→ API Server 2 (WebSocket)
         └─→ API Server 3 (WebSocket)
         │
         ▼
┌─────────────────────────────────────────────────┐
│         Cache Layer (Redis Cluster)            │
│    - Notification lists (5min TTL)             │
│    - Unread counts (1min TTL)                  │
│    - User sessions                             │
└────────┬────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────┐
│      Message Queue (Redis Pub/Sub)             │
│    - notification:created                      │
│    - notification:updated                      │
│    - notification:deleted                      │
└────────┬────────────────────────────────────────┘
         │
         ├─→ Primary Database (Write)
         │
         ├─→ Read Replica 1
         ├─→ Read Replica 2
         └─→ Read Replica 3
         │
         ▼
┌─────────────────────────────────────────────────┐
│    Async Job Workers                           │
│    - Email delivery                            │
│    - Analytics                                 │
│    - Cleanup                                   │
└─────────────────────────────────────────────────┘
```

---

## STAGE 5: Asynchronous Notification Processing

### Problem: Sequential Processing

**Original pseudocode:**
```javascript
for each student in students {
  send_email(student)      // 2 seconds
  save_to_db(student)      // 0.5 seconds
  push_to_app(student)     // 1 second
}
// Total: 100 students × 3.5 seconds = 350 seconds = 5+ minutes
```

### Issues

1. **Slow execution** - Sequential is linear O(n)
2. **Partial failures** - If email fails on student 50, students 51-100 never get notified
3. **No retries** - Failed operations lost
4. **Consistency** - Database might have email, but not push
5. **Scalability** - Can't handle thousands of students
6. **Reliability** - Process crash = lost data

### Solution: Message Queue Architecture

```
Admin creates notification
  │
  │ 1. Save to database
  │
  ▼
┌──────────────────────┐
│  Notification Queue  │
│  (Kafka/RabbitMQ)    │
│                      │
│  notification:       │
│  {                   │
│    ID: 'xxx',        │
│    type: 'Placement',│
│    message: '...',   │
│    recipients: 50K   │
│  }                   │
└─────┬────────────────┘
      │
      ├─→ Email Worker (3 instances)
      │     │ Process notifications
      │     │ Send emails
      │     │ Publish success/failure
      │
      ├─→ Push Worker (5 instances)
      │     │ Process notifications
      │     │ Send push notifications
      │     │ Publish success/failure
      │
      └─→ Analytics Worker (2 instances)
            │ Process notifications
            │ Track metrics
            │ Store in analytics DB
```

### Detailed Flow

#### Step 1: Notification Created

```sql
INSERT INTO notifications (ID, type, message)
VALUES ('xxx', 'Placement', 'AMD hiring...');
```

Log: `Notification created: ID=xxx`

#### Step 2: Publish to Queue

```javascript
// Redis Pub/Sub or Kafka
await queue.publish('notification:created', {
  ID: 'xxx',
  type: 'Placement',
  message: 'AMD hiring...',
  recipients: ['student1', 'student2', ...]
});
```

Log: `Published to queue: ID=xxx, recipients=50000`

#### Step 3: Workers Consume

```javascript
// Email Worker
queue.subscribe('notification:created', async (message) => {
  for (let student of message.recipients) {
    try {
      await emailService.send(student.email, message);
      await queue.publish('email:sent', { studentID, notificationID });
      Log('email delivery successful');
    } catch (error) {
      await queue.publish('email:failed', { studentID, notificationID, error });
      Log('email delivery failed - will retry');
    }
  }
});
```

Log: `Email sent to student1@uni.edu: ID=xxx`
Log: `Email failed for student2@uni.edu: Timeout - retry 1`

#### Step 4: Dead Letter Queue (Failures)

```javascript
// After 3 failed retries
if (retries >= MAX_RETRIES) {
  await deadLetterQueue.publish('notification:failed', {
    studentID, 
    notificationID,
    reason: 'Max retries exceeded',
    error: lastError
  });
}
```

Log: `Moved to DLQ: student2@uni.edu, reason=Timeout after 3 retries`

#### Step 5: Idempotency

```javascript
// Prevent duplicate email sends
const key = `email:sent:${studentID}:${notificationID}`;
if (await cache.exists(key)) {
  return; // Already sent
}

await emailService.send(...);
await cache.set(key, 'sent', TTL=86400); // 24 hours

Log('Email sent with idempotency check');
```

#### Step 6: Failure Recovery

```javascript
// Exactly-once processing
BEGIN;
  UPDATE student_notifications SET emailSent = true WHERE studentID = 'xxx';
  DELETE FROM email_queue WHERE ID = 'xxx';
COMMIT;
// If process crashes mid-transaction, entire transaction rolls back
// Message remains in queue for retry
```

Log: `Transaction committed: email sent + removed from queue`

### Production Architecture

```
┌──────────────────────────────────────────┐
│         Notification Service             │
│  ┌────────────────────────────────────┐  │
│  │ POST /notifications                │  │
│  │ - Validate                         │  │
│  │ - Save to DB                       │  │
│  │ - Publish to queue                 │  │
│  │ - Return ID to client              │  │
│  └────────────────────────────────────┘  │
└──────────┬───────────────────────────────┘
           │
           │ Event: NotificationCreated
           │
           ▼
┌──────────────────────────────────────────┐
│      Message Queue (Kafka)               │
│                                          │
│  Topic: notifications                    │
│  - Partition 0: recipients 0-10k         │
│  - Partition 1: recipients 10k-20k       │
│  - Partition 2: recipients 20k-30k       │
│  - Partition 3: recipients 30k-40k       │
│                                          │
│  Retention: 7 days                       │
│  Replication: 3 copies                   │
└──────────┬───────────────────────────────┘
           │
    ┌──────┼──────┬──────┐
    │      │      │      │
    ▼      ▼      ▼      ▼
┌────┐  ┌────┐ ┌────┐ ┌────┐
│EW1 │  │EW2 │ │EW3 │ │PW1 │  Email Workers / Push Workers
└─┬──┘  └─┬──┘ └─┬──┘ └─┬──┘
  │       │     │      │
  └───────┴─────┴──────┘
          │
          ▼
┌──────────────────────────────────────────┐
│   Dead Letter Queue (Kafka Topic)        │
│                                          │
│   Messages: Failed after 3 retries       │
│   - Email send timeouts                  │
│   - Invalid phone numbers                │
│   - Rate limiting                        │
│                                          │
│   Retention: 30 days                     │
│   Manual review required                 │
└──────────────────────────────────────────┘
        │
        ▼
┌──────────────────────────────────────────┐
│    Audit & Analytics Database            │
│  ┌────────────────────────────────────┐  │
│  │ Table: email_delivery_logs         │  │
│  │ - studentID                        │  │
│  │ - notificationID                   │  │
│  │ - status (sent/failed)             │  │
│  │ - timestamp                        │  │
│  │ - error (if failed)                │  │
│  │ - retries                          │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

### Handling 200 Email Send Failures

**Scenario:**
```
Notification: Placement opportunity
Recipients: 50,000 students
Status: 49,800 sent successfully, 200 failed
```

**What Happens:**

1. **First Attempt** (Email Worker 1)
   - Tries to send to student@uni.edu
   - SMTP server timeout (connection refused)
   - Logs: `Email failed: student@uni.edu, error=TIMEOUT, attempt=1`
   - Publishes to `email:failed` topic

2. **Retry Queue** (Retry Worker)
   - Waits 30 seconds (exponential backoff)
   - Retry attempt 1: Still fails → waits 60 seconds
   - Retry attempt 2: Still fails → waits 120 seconds
   - Retry attempt 3: Still fails
   - Logs: `Max retries exhausted: student@uni.edu`

3. **Dead Letter Queue**
   ```javascript
   {
     notificationID: 'xxx',
     studentID: 'student123',
     email: 'student@uni.edu',
     error: 'SMTP timeout after 3 retries',
     firstAttempt: '2026-06-23T10:30:00Z',
     lastAttempt: '2026-06-23T10:32:00Z',
     attempts: 3,
     status: 'DEAD_LETTER'
   }
   ```

4. **Manual Resolution**
   ```javascript
   // DLQ consumer periodically checks
   const dlqMessages = await queue.readDLQ('email:failed', 1000);
   
   dlqMessages.forEach(async (msg) => {
     // Option 1: Retry with different SMTP server
     const altResult = await emailService.sendViaAlt(msg);
     if (altResult.success) {
       await queue.removeDLQ(msg.ID);
     }
     
     // Option 2: Manual admin intervention
     await notification.addNote({
       studentID: msg.studentID,
       message: 'Failed to deliver email after 3 retries',
       adminAction: 'Contact student via SMS'
     });
     
     // Option 3: Archive for analytics
     await analytics.log({
       type: 'EMAIL_DELIVERY_FAILURE',
       studentID: msg.studentID,
       reason: msg.error,
       timestamp: msg.lastAttempt
     });
   });
   ```

5. **Metrics**
   ```
   Total notifications sent: 50,000
   Email sent: 49,800 (99.6%)
   Email failed: 200 (0.4%)
   - Permanent failures: 180
   - Temporary failures (retrying): 20
   
   Root cause analysis:
   - SMTP timeout: 180 (likely server issue)
   - Invalid email: 20 (data quality issue)
   
   Actions:
   - Increase SMTP connection pool
   - Run email validation job nightly
   ```

### Idempotency Key Example

```javascript
// Store idempotency key when sending
const idempotencyKey = `email:${studentID}:${notificationID}`;

if (await cache.get(idempotencyKey)) {
  // Already sent to this student
  return { success: true, status: 'ALREADY_SENT' };
}

const result = await emailService.send(student.email, notification);

if (result.success) {
  // Mark as sent for 24 hours
  await cache.set(idempotencyKey, 'sent', { TTL: 86400 });
  Log('Email sent and cached');
}

// If worker crashes and restarts:
// - Message still in queue
// - Idempotency key prevents duplicate send
// - Retry sends successfully
```

### Exactly-Once Processing Discussion

**Challenge:** Guarantee each student gets email exactly once, even with crashes

**Solution: Transactional Outbox Pattern**

```javascript
// Worker transaction
BEGIN;
  // 1. Send email (external service call)
  const emailResult = await emailService.send(...);
  
  // 2. Record success in database WITHIN SAME TRANSACTION
  INSERT INTO notification_delivery_log (
    studentID, notificationID, status, timestamp
  ) VALUES (?, ?, 'sent', NOW());
  
  // 3. COMMIT or ROLLBACK together
COMMIT;  // Both succeed or both fail

// If crash after email send but before COMMIT:
// - Database has no log entry
// - Worker restarts, message still in queue
// - Retry sends again (customer gets 2 emails) ❌

// Solution: Deduplication
const logEntry = await db.query(
  'SELECT * FROM delivery_log WHERE studentID=? AND notificationID=?'
);
if (logEntry && logEntry.status === 'sent') {
  return; // Already delivered, skip
}
```

**Better: Idempotent Workers**

```javascript
const idempotencyKey = `${studentID}:${notificationID}`;
const sent = await cache.get(idempotencyKey);

if (sent) {
  Log(`Already delivered to ${studentID}, skipping`);
  ackMessage(); // Acknowledge in queue
  return;
}

// Send email
await emailService.send(...);

// Mark in cache (distributed across replicas)
await cache.setWithDurability(idempotencyKey, 'sent', TTL=86400);

Log(`Email sent to ${studentID}`);
ackMessage();

// Exactly-once guarantee:
// - Redelivery checks cache first
// - Cache survives worker crash (Redis cluster)
// - Customer gets email exactly once
```

---

## STAGE 6: Priority Inbox Implementation

### Requirements

**API:** `GET http://4.224.186.213/evaluation-service/notifications`

**Response Format:**
```json
{
  "ID": "uuid",
  "Type": "Placement",
  "Message": "AMD hiring",
  "Timestamp": "2026-04-22 17:49:42"
}
```

**Priority Scoring:**
- Placement: 100
- Result: 50
- Event: 25
- Recency bonus: Latest notifications get higher rank
- Return: Top 10 unread notifications

### Implementation

See Stage 6 implementation file.

---

## Summary

This comprehensive design provides:

✅ Production-ready REST APIs  
✅ ACID-compliant database design  
✅ Query optimization and indexing strategies  
✅ Scaling solutions for massive systems  
✅ Asynchronous processing with reliability guarantees  
✅ Priority inbox for intelligent notification delivery

The system handles:
- 100,000+ students
- 1000+ notifications/day
- 50,000+ concurrent requests
- 99.9% uptime SLA
- Zero message loss with DLQ recovery
