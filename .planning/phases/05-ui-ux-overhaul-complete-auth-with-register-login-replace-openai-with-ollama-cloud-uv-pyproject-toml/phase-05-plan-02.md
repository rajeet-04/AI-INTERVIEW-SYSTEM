---
phase: 5
plan: 2
name: "complete-auth-jwt"
type: "feature"
autonomous: false
wave: 2
depends_on: ["phase-05-plan-01"]

# Context
@project_context: PROJECT.md

# Requirements
requirements: []

# Objectives
objective: |
  Implement complete authentication system with register, login, JWT tokens,
  and session management. Replace basic auth with production-ready auth.

# Success Criteria
success_criteria:
  - User can register with email/password
  - User can login and receive JWT token
  - Protected routes require valid JWT
  - Session persists across page refreshes
  - Logout invalidates token

---

## Context

### What We're Building
Complete authentication system:
1. **Register**: Email/password with validation
2. **Login**: Credentials → JWT token
3. **JWT Middleware**: Protect routes
4. **Frontend Auth**: Store token, attach to requests

### Why JWT?
- **Stateless**: No server-side session storage
- **Scalable**: Works across multiple servers
- **Secure**: Token signed and verifiable
- **Standard**: Industry best practice

### Architecture
```
Frontend                    Backend
   |                           |
   |-- Register ------------->|--> Hash password (bcrypt)
   |                           |--> Create user
   |                           |<-- Success/Error
   |
   |-- Login --------------->|--> Verify password
   |                           |--> Generate JWT
   |                           |<-- Return token
   |
   |-- API Request --------->|--> Verify JWT
   |    (with token)         |--> Extract user_id
   |                           |--> Return data
   |
   |-- Logout -------------->|--> Client deletes token
```

---

## Tasks

### Task 1: Database User Schema
**Type:** auto
**Files:** `backend/database.py`

**Implementation:**
1. Add users table with proper schema
2. Add indexes for email lookup
3. Add password hash storage

### Task 2: Register Endpoint
**Type:** auto
**Files:** `backend/main.py`, `backend/auth.py`

**Implementation:**
1. Create `/auth/register` endpoint
2. Validate email format
3. Check password strength
4. Hash password with bcrypt
5. Store user in database
6. Return success/error

### Task 3: Login Endpoint
**Type:** auto
**Files:** `backend/auth.py`

**Implementation:**
1. Create `/auth/login` endpoint
2. Verify credentials
3. Generate JWT token
4. Return token + user info

### Task 4: JWT Middleware
**Type:** auto
**Files:** `backend/auth.py`

**Implementation:**
1. Create JWT verify function
2. Create auth middleware
3. Apply to protected routes
4. Extract user_id from token

### Task 5: Frontend Register/Login Pages
**Type:** auto
**Files:** `frontend/src/page/Login.jsx`

**Implementation:**
1. Create Register tab/form
2. Create Login tab/form
3. Add form validation
4. Handle API errors
5. Store token in localStorage

### Task 6: Auth State Management
**Type:** auto
**Files:** `frontend/src/context/AuthContext.jsx`

**Implementation:**
1. Create AuthContext
2. Store user + token
3. Provide login/logout functions
4. Protect routes

### Task 7: Auth Integration
**Type:** checkpoint:human-verify
**Verification:**
1. Register new user
2. Login with credentials
3. Access protected route
4. Logout and verify access denied

---

## Technical Notes

### Database Schema

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
```

### JWT Token Structure

```python
{
    "sub": user_id,  # User identifier
    "exp": expiration,  # Expiry timestamp
    "iat": issued_at,  # Issued timestamp
}
```

### Environment Variables

```
JWT_SECRET=your-secret-key-min-32-chars
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=24
```

### API Endpoints

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/auth/register` | POST | None | Create account |
| `/auth/login` | POST | None | Get token |
| `/auth/me` | GET | JWT | Get current user |
| `/interviews` | GET | JWT | Get user's interviews |

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `backend/database.py` | Modify | Add users table |
| `backend/auth.py` | Modify | Add JWT, register, login |
| `backend/main.py` | Modify | Add auth routes |
| `frontend/src/page/Login.jsx` | Modify | Add register/login forms |
| `frontend/src/context/AuthContext.jsx` | Create | Auth state management |
| `frontend/src/components/ProtectedRoute.jsx` | Create | Route protection |

---

## Key Decisions Made

1. **bcrypt for passwords**: Industry standard, secure
2. **JWT over sessions**: Stateless, scalable
3. **localStorage for token**: Simple, works across refreshes
4. **Context API**: React best practice for auth state
