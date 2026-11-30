# nviXion LMS Backend API Documentation

The **nviXion LMS Backend** is built with Node.js, Express, PostgreSQL, and Prisma ORM. It provides complete authentication, granular role-based access control (RBAC), user profile management, mentorship hierarchy, cohorts, tracks, modular learning paths with progress tracking, and milestone submission & grading pipelines.

- **Base URL**: `http://localhost:5000/api`
- **Authentication**: JWT Bearer Token (`Authorization: Bearer <accessToken>`)
- **Supported Roles**: `INTERN`, `MENTOR`, `ADMIN`, `REVIEWER`

---

## 1. Role-Based Access Control & Permissions Matrix

Each user role maps to explicit granular permissions enforced via `requirePermission(permission)`:

| Permission | Description | INTERN | MENTOR | REVIEWER | ADMIN |
|---|---|:---:|:---:|:---:|:---:|
| `manage:users` | Assign, update, or delete user accounts | ❌ | ❌ | ❌ | ✅ |
| `view:users` | Query and filter the full user directory | ❌ | ✅ | ❌ | ✅ |
| `view:mentees` | View assigned mentees and their progress | ❌ | ✅ | ❌ | ✅ |
| `manage:cohorts` | Create and configure cohorts | ❌ | ❌ | ❌ | ✅ |
| `view:cohorts` | List and view cohort details | ✅ | ✅ | ✅ | ✅ |
| `manage:tracks` | Create and seed curriculum tracks | ❌ | ❌ | ❌ | ✅ |
| `view:tracks` | List and view tracks | ✅ | ✅ | ✅ | ✅ |
| `manage:curriculum` | Create learning paths, modules, lessons | ❌ | ✅ | ❌ | ✅ |
| `view:curriculum` | Browse learning paths, modules, lessons | ✅ | ✅ | ✅ | ✅ |
| `complete:lessons` | Mark lessons completed for self | ✅ | ❌ | ❌ | ✅ |
| `manage:milestones` | Author milestone assignments | ❌ | ✅ | ❌ | ✅ |
| `view:milestones` | View milestones and requirements | ✅ | ✅ | ✅ | ✅ |
| `submit:milestones` | Submit deliverables for self | ✅ | ❌ | ❌ | ✅ |
| `review:milestones` | Grade and review pending submissions | ❌ | ✅ | ✅ | ✅ |
| `view:analytics` | View cohort and LMS analytics | ❌ | ✅ | ❌ | ✅ |

### Ownership & Boundary Rules
- **`INTERN`**: Can only view/edit their own profile (`/api/users/me`), complete their own lessons, and view/submit their own milestone deliverables.
- **`MENTOR`**: Can view and manage their assigned mentees (`/api/users/mentors/:mentorId/mentees` and `/api/progress/users/:userId`). Unassigned mentors cannot inspect non-mentee private records.
- **`ADMIN`**: Global management access across all entities.

---

## 2. Standard JSON Response Envelope & Error Formats

All endpoints return a uniform JSON envelope:

### 200 OK / 201 Created (Success)
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... }
}
```

### 400 Bad Request (Validation or Business Logic Error)
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address format"
    }
  ]
}
```

### 401 Unauthorized (Missing or Invalid Authentication)
```json
{
  "success": false,
  "message": "No token provided. Please authenticate."
}
```
*(Or `"Token expired. Please authenticate again."` / `"Invalid token. Please authenticate again."`)*

### 403 Forbidden (Insufficient Permissions / Ownership Boundary Violation)
```json
{
  "success": false,
  "message": "Forbidden: Requires 'manage:users' permission."
}
```

### 404 Not Found (Entity or Route Not Found)
```json
{
  "success": false,
  "message": "User with id 58c42a22-4876-4be7-a9a3-53d7eef9f270 was not found."
}
```

### 409 Conflict (Duplicate Unique Key)
```json
{
  "success": false,
  "message": "A record with this email already exists.",
  "errors": [
    {
      "field": "email",
      "message": "Unique constraint violated on email"
    }
  ]
}
```

---

## 3. Health Check

### `GET /api/health`
- **Access**: Public
- **Description**: Verifies service status, uptime, and live PostgreSQL connection via Prisma.

#### 200 OK
```json
{
  "status": "ok",
  "uptime": 128.42,
  "timestamp": "2026-11-16T10:00:00.000Z",
  "database": "connected"
}
```

---

## 4. Authentication (`/api/auth`)

### 4.1 Register User
- **`POST /api/auth/register`**
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "intern@nvixion.com",
    "password": "Password123!",
    "fullName": "Jane Intern",
    "role": "INTERN"
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "User registered successfully",
      "data": {
        "user": {
          "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
          "email": "intern@nvixion.com",
          "fullName": "Jane Intern",
          "role": "INTERN",
          "isVerified": false,
          "createdAt": "2026-11-16T10:01:00.000Z"
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [
        {
          "field": "password",
          "message": "Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character"
        }
      ]
    }
    ```
  - **409 Conflict**:
    ```json
    {
      "success": false,
      "message": "A record with this email already exists."
    }
    ```

### 4.2 Login User
- **`POST /api/auth/login`**
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "intern@nvixion.com",
    "password": "Password123!"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Login successful",
      "data": {
        "user": {
          "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
          "email": "intern@nvixion.com",
          "fullName": "Jane Intern",
          "role": "INTERN",
          "isVerified": true
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
      }
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "Invalid email or password."
    }
    ```

### 4.3 Google Sign-In (`POST /api/auth/google`)
- **Access**: Public
- **Description**: Authenticate via Google OAuth 2.0. Automatically links `googleId` to existing accounts by email (preserving role, track, cohort, and progress), or creates a new active `INTERN` user with `authProvider: 'GOOGLE'` and `isVerified: true`.
- **Request Body (Production with ID Token)**:
  ```json
  {
    "idToken": "eyJhbGciOiJSUzI1NiIs..."
  }
  ```
- **Request Body (Dev / Test Mode)**:
  ```json
  {
    "email": "user@nvixion.io",
    "googleId": "google-oauth2|109283746519",
    "fullName": "Google User",
    "avatarUrl": "https://lh3.googleusercontent.com/a/avatar"
  }
  ```
- **Responses**:
  - **200 OK (Existing Account Linked / Authenticated)**:
    ```json
    {
      "success": true,
      "message": "Google authentication successful.",
      "data": {
        "user": {
          "id": "user-uuid-1",
          "email": "user@nvixion.io",
          "fullName": "Google User",
          "role": "INTERN",
          "googleId": "google-oauth2|109283746519",
          "authProvider": "GOOGLE",
          "isVerified": true
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
      }
    }
    ```
  - **201 Created (New User Registered via Google)**:
    ```json
    {
      "success": true,
      "message": "User registered and authenticated via Google successfully.",
      "data": {
        "user": {
          "id": "new-user-uuid",
          "email": "newbie@nvixion.io",
          "fullName": "New Google User",
          "role": "INTERN",
          "googleId": "google-oauth2|9988776655",
          "authProvider": "GOOGLE",
          "isVerified": true
        },
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed: Either idToken or email and googleId must be provided"
    }
    ```

### 4.4 Change Password
- **`POST /api/auth/change-password`**
- **Access**: Private (Authenticated)
- **Request Body**:
  ```json
  {
    "currentPassword": "Password123!",
    "newPassword": "NewStrongPassword123!"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Password changed successfully. Tokens have been refreshed.",
      "data": {
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Current password is incorrect."
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 4.4 Verify Email
- **`POST /api/auth/verify-email`**
- **Access**: Public / Authenticated
- **Request Body**:
  ```json
  {
    "email": "intern@nvixion.com"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Email address verified successfully",
      "data": {
        "isVerified": true
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Verification failed: email or token is required."
    }
    ```

### 4.5 Forgot Password
- **`POST /api/auth/forgot-password`**
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "intern@nvixion.com"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Password reset token generated (simulated delivery in dev mode)",
      "data": {
        "resetToken": "a6f8b91c0e34..."
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "No user found with email intern@nvixion.com."
    }
    ```

### 4.6 Reset Password
- **`POST /api/auth/reset-password`**
- **Access**: Public / Authenticated
- **Request Body**:
  ```json
  {
    "token": "a6f8b91c0e34...",
    "newPassword": "NewStrongPassword123!"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Password reset successfully. Please log in with your new credentials."
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Invalid or expired reset token."
    }
    ```

### 4.7 Refresh Token
- **`POST /api/auth/refresh`**
- **Access**: Public
- **Request Body**:
  ```json
  {
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Tokens refreshed successfully",
      "data": {
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
      }
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "Invalid or expired refresh token."
    }
    ```

### 4.8 Logout
- **`POST /api/auth/logout`**
- **Access**: Authenticated / Public (with `refreshToken`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Logged out successfully"
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No active session found to logout."
    }
    ```

---

## 5. Users (`/api/users`)

### 5.1 Get Current User (`GET /api/users/me`)
- **Access**: Private (Authenticated)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
        "email": "intern@nvixion.com",
        "fullName": "Jane Intern",
        "role": "INTERN",
        "isVerified": true,
        "bio": "Passionate backend engineer",
        "avatarUrl": "https://example.com/avatar.png",
        "skills": ["Node.js", "Express", "PostgreSQL"],
        "portfolioLinks": ["https://github.com/janeintern"],
        "cohort": {
          "id": "c1f7a0b3-1234-4a5b-9c8d-e1f2a3b4c5d6",
          "name": "Fall 2026 Engineering Cohort"
        },
        "track": {
          "id": "t2b6c1d4-5678-4e9f-8a0b-1c2d3e4f5a6b",
          "name": "BACKEND"
        },
        "primaryMentor": {
          "id": "m3c8d1e2-9012-4f3a-9b4c-5d6e7f8a9b0c",
          "fullName": "Senior Mentor",
          "email": "mentor@nvixion.com"
        }
      }
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 5.2 Update Current User Profile (`PATCH /api/users/me`)
- **Access**: Private (Authenticated)
- **Request Body**:
  ```json
  {
    "bio": "Passionate backend engineer with microservices expertise",
    "avatarUrl": "https://example.com/avatar-v2.png",
    "skills": ["Node.js", "PostgreSQL", "Docker", "Redis"],
    "portfolioLinks": ["https://github.com/janeintern", "https://jane.dev"]
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Profile updated successfully",
      "data": {
        "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
        "bio": "Passionate backend engineer with microservices expertise",
        "skills": ["Node.js", "PostgreSQL", "Docker", "Redis"],
        "updatedAt": "2026-11-16T10:15:00.000Z"
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "skills", "message": "Expected array, received string" }]
    }
    ```

### 5.3 List Users (`GET /api/users`)
- **Access**: Private (`view:users` - `ADMIN`, `MENTOR`)
- **Query Parameters**: `role=INTERN&page=1&limit=10&search=Jane`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
          "fullName": "Jane Intern",
          "email": "intern@nvixion.com",
          "role": "INTERN",
          "cohort": { "name": "Fall 2026 Engineering Cohort" },
          "track": { "name": "BACKEND" }
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 10,
        "total": 1,
        "totalPages": 1
      }
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'view:users' permission."
    }
    ```

### 5.4 Get User by ID (`GET /api/users/:id`)
- **Access**: Private (Self, assigned `MENTOR`, or `ADMIN`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
        "fullName": "Jane Intern",
        "email": "intern@nvixion.com",
        "role": "INTERN",
        "progressStats": {
          "completedLessonsCount": 4,
          "totalTrackLessons": 8,
          "progressPercentage": 50,
          "totalMilestoneSubmissions": 1,
          "achievedMilestonesCount": 1
        }
      }
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: You are not authorized to view this user profile."
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "User with id 9aa071ab-24b8-4f44-84c7-8a389ab4be64 was not found."
    }
    ```

### 5.5 List Mentor's Mentees (`GET /api/users/mentors/:mentorId/mentees`)
- **Access**: Private (That `MENTOR` or `ADMIN`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
          "fullName": "Jane Intern",
          "email": "intern@nvixion.com",
          "track": { "name": "BACKEND" },
          "progressStats": {
            "completedLessonsCount": 4,
            "totalTrackLessons": 8,
            "progressPercentage": 50
          }
        }
      ]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: You may only view your own mentees."
    }
    ```

### 5.6 Admin Update User (`PATCH /api/users/:id`)
- **Access**: Private (`manage:users` - `ADMIN`)
- **Request Body**:
  ```json
  {
    "fullName": "Jane Intern Senior",
    "role": "INTERN",
    "isVerified": true
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "User updated successfully",
      "data": {
        "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
        "fullName": "Jane Intern Senior",
        "role": "INTERN",
        "isVerified": true
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "User with id 9aa071ab-24b8-4f44-84c7-8a389ab4be64 was not found."
    }
    ```

### 5.7 Assign User Cohort, Track, Mentor (`PATCH /api/users/:id/assign`)
- **Access**: Private (`manage:users` - `ADMIN`)
- **Request Body**:
  ```json
  {
    "cohortId": "c1f7a0b3-1234-4a5b-9c8d-e1f2a3b4c5d6",
    "trackId": "t2b6c1d4-5678-4e9f-8a0b-1c2d3e4f5a6b",
    "primaryMentorId": "m3c8d1e2-9012-4f3a-9b4c-5d6e7f8a9b0c"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "User assignments updated successfully",
      "data": {
        "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
        "cohortId": "c1f7a0b3-1234-4a5b-9c8d-e1f2a3b4c5d6",
        "trackId": "t2b6c1d4-5678-4e9f-8a0b-1c2d3e4f5a6b",
        "primaryMentorId": "m3c8d1e2-9012-4f3a-9b4c-5d6e7f8a9b0c"
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Invalid mentorId: User must possess MENTOR role."
    }
    ```

### 5.8 Delete User (`DELETE /api/users/:id`)
- **Access**: Private (`manage:users` - `ADMIN`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "User deleted successfully"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "User with id 9aa071ab-24b8-4f44-84c7-8a389ab4be64 was not found."
    }
    ```

---

## 6. Cohorts & Tracks (`/api/cohorts`, `/api/tracks`)

### 6.1 List Tracks (`GET /api/tracks`)
- **Access**: Private (`view:tracks` - `ADMIN`, `MENTOR`, `REVIEWER`, `INTERN`)
- **Query Parameters**: `isActive=true`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "t1-uiux",
          "name": "UI_UX",
          "description": "User Experience and Interface Design Track",
          "isActive": true,
          "_count": {
            "users": 15,
            "learningPaths": 2
          }
        },
        {
          "id": "t2-frontend",
          "name": "FRONTEND",
          "description": "Modern React and Web Architecture Track",
          "isActive": true,
          "_count": {
            "users": 28,
            "learningPaths": 3
          }
        },
        {
          "id": "t3-backend",
          "name": "BACKEND",
          "description": "Scalable Microservices, Node.js, and Databases Track",
          "isActive": true,
          "_count": {
            "users": 35,
            "learningPaths": 3
          }
        }
      ]
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 6.2 Get Track Details by Code or ID (`GET /api/tracks/:id`)
- **Access**: Private (`view:tracks` - `ADMIN`, `MENTOR`, `REVIEWER`, `INTERN`)
- **Parameters**: `:id` can be UUID or role track code (`UI_UX`, `FRONTEND`, `BACKEND`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "t3-backend",
        "name": "BACKEND",
        "description": "Scalable Microservices, Node.js, and Databases Track",
        "isActive": true,
        "learningPaths": [ ... ],
        "enrolledInterns": [
          {
            "id": "u1",
            "fullName": "Jane Intern",
            "email": "intern@nvixion.com",
            "completedLessonsCount": 6,
            "totalTrackLessons": 10,
            "progressPercentage": 60
          }
        ],
        "stats": {
          "totalInterns": 35,
          "totalLearningPaths": 3,
          "totalModules": 9,
          "totalLessons": 27,
          "averageTrackCompletionPercentage": 60
        },
        "averageTrackCompletionPercentage": 60
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Track with identifier 'MOBILE' was not found."
    }
    ```

### 6.3 Create Track (`POST /api/tracks`)
- **Access**: Private (`manage:tracks` - `ADMIN`)
- **Request Body**:
  ```json
  {
    "code": "BACKEND",
    "name": "BACKEND",
    "description": "Backend Engineering and Microservices",
    "isActive": true
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Track created successfully.",
      "data": {
        "id": "t3-backend",
        "name": "BACKEND",
        "description": "Backend Engineering and Microservices",
        "isActive": true
      }
    }
    ```
  - **409 Conflict**:
    ```json
    {
      "success": false,
      "message": "Track 'BACKEND' already exists."
    }
    ```

### 6.4 Update Track (`PATCH /api/tracks/:id`)
- **Access**: Private (`manage:tracks` - `ADMIN`)
- **Request Body**:
  ```json
  {
    "description": "Updated backend engineering and distributed systems curriculum"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Track updated successfully.",
      "data": {
        "id": "t3-backend",
        "name": "BACKEND",
        "description": "Updated backend engineering and distributed systems curriculum"
      }
    }
    ```

### 6.5 Delete Track (`DELETE /api/tracks/:id`)
- **Access**: Private (`manage:tracks` - `ADMIN`)
- **Description**: Safely unassigns users assigned to this track first, then removes the track.
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Track 'BACKEND' safely removed and assigned users unassigned."
    }
    ```

### 6.6 Seed Tracks (`POST /api/tracks/seed`)
- **Access**: Private (`manage:tracks` - `ADMIN`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Default tracks seeded successfully.",
      "data": [ ... ]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'manage:tracks' permission."
    }
    ```

### 6.7 List Cohorts (`GET /api/cohorts`)
- **Access**: Private (`view:cohorts` - `ADMIN`, `MENTOR`, `REVIEWER`, `INTERN`)
- **Query Parameters**: `page=1&limit=10&search=Alpha&isActive=true`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "c1f7a0b3-1234-4a5b-9c8d-e1f2a3b4c5d6",
          "name": "Alpha 2026 Cohort",
          "description": "Foundational cohort for Q1-Q2 engineering interns",
          "startDate": "2026-01-15T00:00:00.000Z",
          "endDate": "2026-07-15T00:00:00.000Z",
          "isActive": true,
          "_count": {
            "users": 24,
            "learningPaths": 3
          }
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 10,
        "total": 1,
        "totalPages": 1
      }
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 6.4 Get Cohort Details (`GET /api/cohorts/:id`)
- **Access**: Private (`view:cohorts` - `ADMIN`, `MENTOR`, `REVIEWER`, `INTERN`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "c1f7a0b3-1234-4a5b-9c8d-e1f2a3b4c5d6",
        "name": "Alpha 2026 Cohort",
        "description": "Foundational cohort for Q1-Q2 engineering interns",
        "startDate": "2026-01-15T00:00:00.000Z",
        "endDate": "2026-07-15T00:00:00.000Z",
        "isActive": true,
        "users": [ ... ],
        "interns": [
          {
            "id": "u1",
            "fullName": "Alice Intern",
            "email": "alice@nvixion.com",
            "role": "INTERN",
            "track": { "id": "t3-backend", "name": "BACKEND" },
            "progressPercentage": 60,
            "completedLessons": 6,
            "totalTrackLessons": 10
          }
        ],
        "mentors": [
          {
            "id": "m1",
            "fullName": "Senior Mentor",
            "email": "mentor@nvixion.com",
            "role": "MENTOR"
          }
        ],
        "assignedTracks": [
          {
            "id": "t3-backend",
            "name": "BACKEND",
            "description": "Scalable Microservices, Node.js, and Databases Track"
          }
        ],
        "averageProgressPercentage": 60,
        "stats": {
          "totalMembers": 24,
          "totalInterns": 20,
          "totalMentors": 4,
          "assignedTracksCount": 3,
          "averageProgressPercentage": 60
        }
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Cohort with id c1f7a0b3-1234-4a5b-9c8d-e1f2a3b4c5d6 was not found."
    }
    ```

### 6.5 Create Cohort (`POST /api/cohorts`)
- **Access**: Private (`manage:cohorts` - `ADMIN`)
- **Request Body**:
  ```json
  {
    "name": "Beta 2026 Engineering Cohort",
    "description": "Full lifecycle engineering cohort",
    "startDate": "2026-08-01T00:00:00.000Z",
    "endDate": "2027-02-01T00:00:00.000Z",
    "isActive": true
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Cohort created successfully.",
      "data": {
        "id": "c2f8b1c4-5678-4b6c-8d9e-f2a3b4c5d6e7",
        "name": "Beta 2026 Engineering Cohort",
        "description": "Full lifecycle engineering cohort",
        "startDate": "2026-08-01T00:00:00.000Z",
        "endDate": "2027-02-01T00:00:00.000Z",
        "isActive": true
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "endDate", "message": "startDate must be before endDate." }]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Access denied. Missing required permission: 'manage:cohorts'"
    }
    ```

### 6.6 Update Cohort (`PATCH /api/cohorts/:id`)
- **Access**: Private (`manage:cohorts` - `ADMIN`)
- **Request Body**:
  ```json
  {
    "description": "Updated cohort training curriculum objectives",
    "isActive": false
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Cohort updated successfully.",
      "data": {
        "id": "c2f8b1c4-5678-4b6c-8d9e-f2a3b4c5d6e7",
        "name": "Beta 2026 Engineering Cohort",
        "description": "Updated cohort training curriculum objectives",
        "isActive": false
      }
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Access denied. Missing required permission: 'manage:cohorts'"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Cohort with id c2f8b1c4-5678-4b6c-8d9e-f2a3b4c5d6e7 was not found."
    }
    ```

### 6.7 Delete Cohort (`DELETE /api/cohorts/:id`)
- **Access**: Private (`manage:cohorts` - `ADMIN`)
- **Description**: Safely unassigns all members and learning paths from the cohort, then removes the cohort record.
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Cohort safely removed and enrolled users unassigned."
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Access denied. Missing required permission: 'manage:cohorts'"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Cohort with id c2f8b1c4-5678-4b6c-8d9e-f2a3b4c5d6e7 was not found."
    }
    ```

### 6.8 Enroll Members (`POST /api/cohorts/:id/members`)
- **Access**: Private (`manage:cohorts` - `ADMIN`)
- **Request Body**:
  ```json
  {
    "userIds": ["9aa071ab-24b8-4f44-84c7-8a389ab4be64"],
    "trackId": "t3-backend",
    "primaryMentorId": "m1"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Successfully enrolled 1 user(s) into cohort 'Beta 2026 Engineering Cohort'.",
      "data": {
        "cohortId": "c2f8b1c4-5678-4b6c-8d9e-f2a3b4c5d6e7",
        "cohortName": "Beta 2026 Engineering Cohort",
        "enrolledCount": 1,
        "userIds": ["9aa071ab-24b8-4f44-84c7-8a389ab4be64"],
        "trackId": "t3-backend",
        "primaryMentorId": "m1"
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Assigned primary mentor must possess the MENTOR role."
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Access denied. Missing required permission: 'manage:cohorts'"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Cohort with id c2f8b1c4-5678-4b6c-8d9e-f2a3b4c5d6e7 was not found."
    }
    ```

### 6.9 Remove Member (`DELETE /api/cohorts/:id/members/:userId`)
- **Access**: Private (`manage:cohorts` - `ADMIN`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "User 'Jane Intern' successfully removed from cohort 'Beta 2026 Engineering Cohort'.",
      "data": {
        "userId": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
        "cohortId": "c2f8b1c4-5678-4b6c-8d9e-f2a3b4c5d6e7"
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "User 'Jane Intern' is not enrolled in cohort 'Beta 2026 Engineering Cohort'."
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Access denied. Missing required permission: 'manage:cohorts'"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "User with id 9aa071ab-24b8-4f44-84c7-8a389ab4be64 was not found."
    }
    ```

---

## 7. Learning Paths (`/api/learning-paths`)

### 7.1 List Learning Paths (`GET /api/learning-paths`)
- **Access**: Private (`view:curriculum`)
- **Query Parameters**: `trackId=...&cohortId=...`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "lp-backend-core",
          "title": "Backend Engineering Master Path",
          "description": "Comprehensive backend curriculum covering Node, DBs, and APIs",
          "trackId": "t3-backend",
          "cohortId": null,
          "totalModules": 3,
          "completedModules": 1,
          "totalLessons": 9,
          "completedLessons": 3,
          "progressPercentage": 33,
          "progress": {
            "totalLessons": 9,
            "completedLessons": 3,
            "completionPercentage": 33,
            "isCompleted": false
          },
          "nextLesson": {
            "id": "lesson-db-indexing",
            "title": "PostgreSQL Indexing & Optimization",
            "moduleId": "mod-databases"
          },
          "modules": [ ... ]
        }
      ]
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 7.2 Get Learning Path Details (`GET /api/learning-paths/:id`)
- **Access**: Private (`view:curriculum`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "lp-backend-core",
        "title": "Backend Engineering Master Path",
        "totalModules": 3,
        "completedModules": 1,
        "totalLessons": 9,
        "completedLessons": 3,
        "progressPercentage": 33,
        "nextLesson": {
          "id": "lesson-db-indexing",
          "title": "PostgreSQL Indexing & Optimization"
        },
        "modules": [
          {
            "id": "mod-1",
            "title": "Module 1: REST API Foundations",
            "isCompleted": true,
            "lessons": [ ... ],
            "milestones": [ ... ]
          }
        ]
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Learning path with id lp-backend-core was not found."
    }
    ```

### 7.3 Create Learning Path (`POST /api/learning-paths`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "title": "Advanced Microservices & Kafka",
    "description": "Event-driven architecture with Kafka and RabbitMQ",
    "trackId": "t3-backend"
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Learning path created successfully",
      "data": {
        "id": "lp-kafka-101",
        "title": "Advanced Microservices & Kafka",
        "trackId": "t3-backend"
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "title", "message": "Title is required" }]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'manage:curriculum' permission."
    }
    ```

### 7.4 Update Learning Path (`PATCH /api/learning-paths/:id`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "title": "Advanced Microservices Architecture (Updated)",
    "description": "Updated event-driven systems curriculum"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Learning path updated successfully",
      "data": {
        "id": "lp-kafka-101",
        "title": "Advanced Microservices Architecture (Updated)"
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Learning path with id lp-kafka-101 was not found."
    }
    ```

### 7.5 Delete Learning Path (`DELETE /api/learning-paths/:id`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Learning path deleted successfully"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Learning path with id lp-kafka-101 was not found."
    }
    ```

---

## 8. Modules (`/api/modules`)

### 8.1 List Modules (`GET /api/modules`)
- **Access**: Private (`view:curriculum`)
- **Query Parameters**: `learningPathId=...`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "mod-1-express",
          "title": "Express.js Architecture",
          "order": 1,
          "durationMins": 90,
          "isLockedByDefault": false,
          "prerequisiteModuleId": null,
          "isUnlocked": true,
          "totalLessons": 4,
          "completedLessons": 4,
          "isCompleted": true,
          "progressPercentage": 100
        }
      ]
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 8.2 Get Module Details (`GET /api/modules/:id`)
- **Access**: Private (`view:curriculum`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "mod-1-express",
        "title": "Express.js Architecture",
        "isLockedByDefault": false,
        "prerequisiteModuleId": null,
        "isUnlocked": true,
        "totalLessons": 4,
        "completedLessons": 4,
        "isCompleted": true,
        "lessons": [ ... ],
        "milestones": [ ... ]
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Module with id mod-1-express was not found."
    }
    ```

### 8.3 Create Module (`POST /api/modules`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "title": "Docker Containerization & CI/CD",
    "description": "Multi-stage builds, compose networks, and GitHub Actions",
    "order": 4,
    "durationMins": 120,
    "learningPathId": "lp-backend-core",
    "prerequisiteModuleId": "mod-1-express",
    "isLockedByDefault": false
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Module created successfully",
      "data": {
        "id": "mod-docker-ci",
        "title": "Docker Containerization & CI/CD",
        "order": 4,
        "prerequisiteModuleId": "mod-1-express",
        "isLockedByDefault": false
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "learningPathId", "message": "Invalid UUID format" }]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'manage:curriculum' permission."
    }
    ```

### 8.4 Update Module (`PATCH /api/modules/:id`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "durationMins": 150,
    "description": "Updated containerization instructions",
    "prerequisiteModuleId": "mod-1-express",
    "isLockedByDefault": false
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Module updated successfully",
      "data": {
        "id": "mod-docker-ci",
        "durationMins": 150,
        "prerequisiteModuleId": "mod-1-express",
        "isLockedByDefault": false
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Module with id mod-docker-ci was not found."
    }
    ```

### 8.5 Reorder Modules (`PATCH /api/modules/reorder`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "items": [
      { "id": "mod-uuid-1", "order": 2 },
      { "id": "mod-uuid-2", "order": 1 }
    ]
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Modules reordered successfully.",
      "data": [
        { "id": "mod-uuid-1", "title": "Module 1", "order": 2 },
        { "id": "mod-uuid-2", "title": "Module 2", "order": 1 }
      ]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'manage:curriculum' permission."
    }
    ```

### 8.6 Delete Module (`DELETE /api/modules/:id`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Module deleted successfully"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Module with id mod-docker-ci was not found."
    }
    ```

---

## 9. Lessons (`/api/lessons`)

### 9.1 List Lessons (`GET /api/lessons`)
- **Access**: Private (`view:curriculum`)
- **Query Parameters**: `moduleId=...`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "lesson-jwt-auth",
          "title": "JWT Auth & Token Rotation Strategies",
          "order": 1,
          "durationMins": 45,
          "type": "READING",
          "isCompleted": true,
          "completedAt": "2026-11-16T10:10:00.000Z"
        }
      ]
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 9.2 Get Lesson Details (`GET /api/lessons/:id`)
- **Access**: Private (`view:curriculum`)
- **Description**: Returns lesson details and automatically records/updates `lastAccessedAt` for the authenticated intern. For `INTERN` users, enforcing module prerequisite and sequential lesson ordering.
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "lesson-jwt-auth",
        "title": "JWT Auth & Token Rotation Strategies",
        "content": "# Authentication Strategies\nToken rotation enables...",
        "resourceUrl": "https://auth0.com/docs/secure/tokens",
        "order": 1,
        "durationMins": 45,
        "type": "READING",
        "isCompleted": true,
        "isUnlocked": true,
        "completedAt": "2026-11-16T10:10:00.000Z",
        "startedAt": "2026-11-16T09:45:00.000Z",
        "lastAccessedAt": "2026-11-16T10:15:00.000Z",
        "module": {
          "id": "mod-1-express",
          "title": "Express.js Architecture",
          "learningPathId": "lp-backend-core"
        }
      }
    }
    ```
  - **403 Forbidden (Locked Prerequisite Module)**:
    ```json
    {
      "success": false,
      "message": "Access denied: Prerequisite module must be 100% completed before accessing this lesson."
    }
    ```
  - **403 Forbidden (Sequential Locking In Module)**:
    ```json
    {
      "success": false,
      "message": "Access denied: Please complete previous lessons in this module before accessing this lesson."
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Lesson with id lesson-jwt-auth was not found."
    }
    ```

### 9.3 Create Lesson (`POST /api/lessons`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "title": "Database Connection Pooling with PgBouncer",
    "content": "PgBouncer manages persistent pool connections to PostgreSQL...",
    "resourceUrl": "https://www.pgbouncer.org/usage.html",
    "order": 5,
    "durationMins": 30,
    "type": "READING",
    "moduleId": "mod-1-express"
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Lesson created successfully",
      "data": {
        "id": "lesson-pgbouncer",
        "title": "Database Connection Pooling with PgBouncer",
        "order": 5
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "title", "message": "Title is required" }]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'manage:curriculum' permission."
    }
    ```

### 9.4 Update Lesson (`PATCH /api/lessons/:id`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "durationMins": 40,
    "type": "EXERCISE"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Lesson updated successfully",
      "data": {
        "id": "lesson-pgbouncer",
        "durationMins": 40,
        "type": "EXERCISE"
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Lesson with id lesson-pgbouncer was not found."
    }
    ```

### 9.5 Reorder Lessons (`PATCH /api/lessons/reorder`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "items": [
      { "id": "lesson-uuid-1", "order": 1 },
      { "id": "lesson-uuid-2", "order": 2 }
    ]
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Lessons reordered successfully.",
      "data": [
        { "id": "lesson-uuid-1", "title": "Lesson 1", "order": 1 },
        { "id": "lesson-uuid-2", "title": "Lesson 2", "order": 2 }
      ]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'manage:curriculum' permission."
    }
    ```

### 9.6 Delete Lesson (`DELETE /api/lessons/:id`)
- **Access**: Private (`manage:curriculum` - `ADMIN`, `MENTOR`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Lesson deleted successfully"
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Lesson with id lesson-pgbouncer was not found."
    }
    ```

### 9.7 Mark Lesson Complete / Toggle Progress (`POST /api/lessons/:id/complete`)
- **Access**: Private (`complete:lessons` - `INTERN`, `ADMIN`)
- **Request Body** *(Optional)*:
  ```json
  {
    "completed": true
  }
  ```
  *(Omit `completed` or provide `false` to toggle/revert)*
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Lesson marked as completed.",
      "data": {
        "lessonId": "lesson-jwt-auth",
        "isCompleted": true,
        "completed": true,
        "completedAt": "2026-11-16T10:20:00.000Z",
        "startedAt": "2026-11-16T09:45:00.000Z",
        "lastAccessedAt": "2026-11-16T10:20:00.000Z",
        "moduleProgress": {
          "moduleId": "mod-1-express",
          "totalLessons": 5,
          "completedLessons": 5,
          "progressPercentage": 100,
          "isCompleted": true
        },
        "learningPathProgress": {
          "learningPathId": "lp-backend-core",
          "totalLessons": 10,
          "completedLessons": 6,
          "progressPercentage": 60
        }
      }
    }
    ```
  - **403 Forbidden (Missing Permission)**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'complete:lessons' permission."
    }
    ```
  - **403 Forbidden (Locked Prerequisite Module)**:
    ```json
    {
      "success": false,
      "message": "Access denied: Prerequisite module must be 100% completed before accessing this lesson."
    }
    ```
  - **403 Forbidden (Sequential Locking In Module)**:
    ```json
    {
      "success": false,
      "message": "Access denied: Please complete previous lessons in this module before accessing this lesson."
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Lesson with id lesson-jwt-auth was not found."
    }
    ```

---

## 10. Progress Tracking (`/api/progress`)

### 10.1 Get Authenticated User Progress (`GET /api/progress/me`)
- **Access**: Private (`view:curriculum` - `INTERN`)
- **Description**: Computes track curriculum progress, module breakdown, milestone submissions, and identifies the next uncompleted lesson in chronological curriculum order.
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "user": {
          "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
          "fullName": "Jane Intern",
          "email": "intern@nvixion.com",
          "role": "INTERN"
        },
        "track": {
          "id": "t3-backend",
          "name": "BACKEND"
        },
        "cohort": {
          "id": "c1f7a0b3-1234-4a5b-9c8d-e1f2a3b4c5d6",
          "name": "Fall 2026 Engineering Cohort"
        },
        "totalLessons": 10,
        "completedLessons": 6,
        "progressPercentage": 60,
        "totalModules": 3,
        "completedModules": 1,
        "nextLesson": {
          "id": "lesson-redis-caching",
          "title": "Distributed Caching with Redis",
          "moduleId": "mod-databases"
        },
        "modules": [
          {
            "id": "mod-1-express",
            "title": "Express.js Architecture",
            "order": 1,
            "totalLessons": 5,
            "completedLessons": 5,
            "progressPercentage": 100,
            "isCompleted": true,
            "lessons": [ ... ]
          }
        ],
        "milestonesSummary": {
          "totalMilestones": 3,
          "submittedMilestones": 1,
          "achievedMilestones": 1,
          "pendingReviewMilestones": 0,
          "milestones": [ ... ]
        }
      }
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 10.2 Get Progress History Log (`GET /api/progress/history`)
- **Access**: Private (`view:curriculum` - Authenticated)
- **Description**: Returns chronological log of user lesson engagement and completions ordered by `lastAccessedAt` / `completedAt` descending.
- **Query Parameters**: `page=1&limit=10&completedOnly=true`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "progress-uuid-1",
          "completed": true,
          "completedAt": "2026-11-20T00:30:00.000Z",
          "startedAt": "2026-11-20T00:00:00.000Z",
          "lastAccessedAt": "2026-11-20T00:30:00.000Z",
          "lesson": {
            "id": "lesson-1",
            "title": "JWT Auth & Token Rotation Strategies",
            "type": "READING",
            "durationMins": 45,
            "module": {
              "id": "mod-1",
              "title": "Express.js Architecture",
              "learningPath": {
                "id": "lp-1",
                "title": "Backend Engineering Master Path",
                "track": { "id": "t3", "name": "BACKEND" }
              }
            }
          }
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 10,
        "total": 1,
        "totalPages": 1
      }
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 10.3 Get Specific User Progress (`GET /api/progress/users/:userId`)
- **Access**: Private (`view:curriculum` - `ADMIN`, assigned `MENTOR`, or self)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "user": {
          "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
          "fullName": "Jane Intern"
        },
        "totalLessons": 10,
        "completedLessons": 6,
        "progressPercentage": 60,
        "modules": [ ... ]
      }
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: You can only view progress of your assigned mentees."
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "User with id 9aa071ab-24b8-4f44-84c7-8a389ab4be64 was not found."
    }
    ```

---

## 11. Milestones & Submissions (`/api/milestones`)

### 11.1 List Milestones (`GET /api/milestones`)
- **Access**: Private (`view:milestones`)
- **Query Parameters**: `moduleId=...`
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "ms-microservices-saga",
          "title": "Distributed Transaction Saga Implementation",
          "order": 1,
          "dueDate": "2026-12-01T00:00:00.000Z",
          "rubricCriteria": [
            "Choreography outbox pattern configured",
            "Idempotency keys handled in consumers",
            "Unit tests achieve 85%+ coverage"
          ],
          "status": "ACHIEVED",
          "score": 95,
          "feedback": "Outstanding implementation of transactional outbox pattern."
        }
      ]
    }
    ```
  - **401 Unauthorized**:
    ```json
    {
      "success": false,
      "message": "No token provided. Please authenticate."
    }
    ```

### 11.2 Get Milestone Details (`GET /api/milestones/:id`)
- **Access**: Private (`view:milestones`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "id": "ms-microservices-saga",
        "title": "Distributed Transaction Saga Implementation",
        "description": "Implement choreography saga with outbox pattern and consumer idempotency.",
        "rubricCriteria": [
          "Choreography outbox pattern configured",
          "Idempotency keys handled in consumers"
        ],
        "submissions": [
          {
            "id": "sub-12345",
            "artifactUrl": "https://github.com/nvixion-intern/distributed-saga-service",
            "notes": "Completed choreography saga with outbox pattern",
            "version": 1,
            "status": "ACHIEVED",
            "score": 95,
            "feedback": "Outstanding implementation of transactional outbox pattern.",
            "reviewer": {
              "id": "rev-1",
              "fullName": "Staff Reviewer"
            }
          }
        ]
      }
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Milestone with id ms-microservices-saga was not found."
    }
    ```

### 11.3 Create Milestone (`POST /api/milestones`)
- **Access**: Private (`manage:milestones` - `ADMIN`, `MENTOR`)
- **Request Body**:
  ```json
  {
    "title": "Distributed Transaction Saga Implementation",
    "description": "Implement choreography saga with outbox pattern.",
    "order": 1,
    "dueDate": "2026-12-01T00:00:00.000Z",
    "rubricCriteria": [
      "Choreography outbox pattern configured",
      "Idempotency keys handled in consumers",
      "Unit tests achieve 85%+ coverage"
    ],
    "moduleId": "mod-databases"
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Milestone created successfully",
      "data": {
        "id": "ms-microservices-saga",
        "title": "Distributed Transaction Saga Implementation",
        "order": 1
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "rubricCriteria", "message": "At least one rubric criterion is required" }]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'manage:milestones' permission."
    }
    ```

### 11.4 Submit Milestone Deliverable (`POST /api/milestones/:id/submit`)
- **Access**: Private (`submit:milestones` - `INTERN`)
- **Request Body**:
  ```json
  {
    "artifactUrl": "https://github.com/nvixion-intern/distributed-saga-service",
    "notes": "Completed choreography saga with outbox pattern and Kafka consumers."
  }
  ```
- **Responses**:
  - **201 Created**:
    ```json
    {
      "success": true,
      "message": "Milestone submitted successfully",
      "data": {
        "id": "sub-12345",
        "milestoneId": "ms-microservices-saga",
        "internId": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
        "artifactUrl": "https://github.com/nvixion-intern/distributed-saga-service",
        "version": 1,
        "status": "SUBMITTED",
        "submittedAt": "2026-11-16T10:25:00.000Z"
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "artifactUrl", "message": "Must be a valid URL" }]
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Milestone with id ms-microservices-saga was not found."
    }
    ```

### 11.5 Get Review Queue (`GET /api/milestones/submissions/queue`)
- **Access**: Private (`review:milestones` - `REVIEWER`, `MENTOR`, `ADMIN`)
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "sub-12345",
          "status": "SUBMITTED",
          "artifactUrl": "https://github.com/nvixion-intern/distributed-saga-service",
          "notes": "Completed choreography saga with outbox pattern",
          "intern": {
            "id": "9aa071ab-24b8-4f44-84c7-8a389ab4be64",
            "fullName": "Jane Intern",
            "email": "intern@nvixion.com"
          },
          "milestone": {
            "id": "ms-microservices-saga",
            "title": "Distributed Transaction Saga Implementation",
            "rubricCriteria": [ ... ]
          }
        }
      ]
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'review:milestones' permission."
    }
    ```

### 11.6 Review / Grade Submission (`PATCH /api/milestones/submissions/:submissionId/review`)
- **Access**: Private (`review:milestones` - `REVIEWER`, `MENTOR`, `ADMIN`)
- **Request Body**:
  ```json
  {
    "status": "ACHIEVED",
    "score": 95,
    "feedback": "Outstanding implementation of transactional outbox pattern."
  }
  ```
  *(Status options: `ACHIEVED`, `REVISION_REQUIRED`, `UNDER_REVIEW`)*
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Submission reviewed successfully",
      "data": {
        "id": "sub-12345",
        "status": "ACHIEVED",
        "score": 95,
        "feedback": "Outstanding implementation of transactional outbox pattern.",
        "reviewedAt": "2026-11-16T10:30:00.000Z",
        "reviewer": {
          "id": "rev-1",
          "fullName": "Staff Reviewer"
        }
      }
    }
    ```
  - **400 Bad Request**:
    ```json
    {
      "success": false,
      "message": "Validation failed",
      "errors": [{ "field": "score", "message": "Score must be between 0 and 100" }]
    }
    ```
  - **404 Not Found**:
    ```json
    {
      "success": false,
      "message": "Submission with id sub-12345 was not found."
    }
    ```

---

## 12. Notifications & Preferences (`/api/notifications`)

### GET `/api/notifications`
Retrieves authenticated user's notifications. Dynamically checks for upcoming deadlines (within 72 hours) and overdue milestones, auto-creating notification records if enabled in user preferences.
- **Access**: Private (Authenticated User)
- **Query Parameters**:
  - `unreadOnly` (optional: `true` / `false`): Filter only unread notifications.
  - `type` (optional): Filter by `MENTOR_FEEDBACK`, `REVIEW_UPDATE`, `OVERDUE_ASSESSMENT`, `OVERDUE_MILESTONE`, `UPCOMING_DEADLINE`.
- **Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "notif-uuid-1",
        "userId": "user-uuid",
        "type": "MENTOR_FEEDBACK",
        "title": "Milestone Review: Outbox Saga",
        "message": "Your submission was marked as ACHIEVED. Score: 98.5",
        "link": "/milestones/milestone-uuid",
        "isRead": false,
        "metadata": { "milestoneId": "milestone-uuid", "score": 98.5 },
        "createdAt": "2026-11-22T20:00:00.000Z"
      }
    ],
    "unreadCount": 1,
    "total": 1
  }
}
```

### PATCH `/api/notifications/:id/read`
Marks a specific notification as read.
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Notification marked as read.",
  "data": { "id": "notif-uuid-1", "isRead": true }
}
```

### PATCH `/api/notifications/read-all`
Marks all notifications for the user as read.
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "All notifications marked as read.",
  "data": { "count": 5 }
}
```

### GET `/api/notifications/preferences`
Fetches user notification preferences (auto-creates default true if missing).
- **Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "userId": "user-uuid",
    "mentorFeedback": true,
    "reviewUpdates": true,
    "overdueAssessments": true,
    "overdueMilestones": true,
    "upcomingDeadlines": true,
    "emailDigest": false
  }
}
```

### PATCH `/api/notifications/preferences`
Updates user notification preferences.
- **Request Body**:
```json
{
  "upcomingDeadlines": true,
  "emailDigest": true
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Notification preferences updated successfully.",
  "data": { ... }
}
```

---

## 13. Capstone Workspaces & 5-Stage Review Workflow (`/api/capstones`)

### GET `/api/capstones/cohort/:cohortId`
Fetches cohort capstone workspace. **Auto-seeds** a comprehensive default Capstone Workspace with scope, sprint plans (5 sprints), deliverables (5 items), checkpoints (5 items), and all 5 review stages (`PRD_SIGNOFF`, `DESIGN_REVIEW`, `MVP_DEMO`, `MIDPOINT_REVIEW`, `FINAL_DEMO`) if none exists yet for the cohort.
- **Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "id": "capstone-uuid",
    "cohortId": "cohort-uuid",
    "title": "Winter Cohort Capstone Project - nviXion Enterprise Platform",
    "projectScope": "Build an end-to-end multi-tenant learning management and talent assessment system...",
    "repoUrl": "https://github.com/nvixion/nvixion-lms-capstone",
    "sprintPlans": [ ... ],
    "deliverables": [ ... ],
    "checkpoints": [ ... ],
    "reviews": [
      { "stage": "PRD_SIGNOFF", "status": "NOT_STARTED" },
      { "stage": "DESIGN_REVIEW", "status": "NOT_STARTED" },
      { "stage": "MVP_DEMO", "status": "NOT_STARTED" },
      { "stage": "MIDPOINT_REVIEW", "status": "NOT_STARTED" },
      { "stage": "FINAL_DEMO", "status": "NOT_STARTED" }
    ]
  }
}
```

### POST `/api/capstones/:id/stages/:stage/submit`
Intern submits stage artifact URL and explanatory notes.
- **Supported Stages**: `PRD_SIGNOFF`, `DESIGN_REVIEW`, `MVP_DEMO`, `MIDPOINT_REVIEW`, `FINAL_DEMO`.
- **Request Body**:
```json
{
  "artifactUrl": "https://docs.nvixion.io/prd/v1",
  "notes": "Finalized requirements specification and architectural diagrams."
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Stage PRD_SIGNOFF artifact submitted successfully.",
  "data": {
    "stage": "PRD_SIGNOFF",
    "status": "SUBMITTED",
    "artifactUrl": "https://docs.nvixion.io/prd/v1"
  }
}
```

### PATCH `/api/capstones/:id/stages/:stage/review`
Mentors, Reviewers, and Admins review and grade a stage (`status`: `APPROVED`, `CHANGES_REQUESTED`, `SUBMITTED`, `NOT_STARTED`). Automatically triggers an instant notification to cohort interns.
- **Request Body**:
```json
{
  "status": "APPROVED",
  "score": 95.0,
  "feedback": "PRD clearly captures core domain entities and boundary requirements."
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Stage PRD_SIGNOFF review updated successfully.",
  "data": {
    "stage": "PRD_SIGNOFF",
    "status": "APPROVED",
    "score": 95.0,
    "reviewer": { "fullName": "Staff Mentor", "role": "MENTOR" }
  }
}
```

---

## 14. Assessments, Quizzes & Rubric Grading (`/api/assessments`)

### GET `/api/assessments` & GET `/api/assessments/:id`
Lists all published assessments. For `INTERN` users, `correctAnswers` is automatically stripped from quiz questions to protect test integrity. Includes user previous attempt counts and history.

### POST `/api/assessments/:id/submit`
Intern submits quiz or assignment attempt.
- **Quiz Auto-Grading**: Automatically scores `SINGLE_CHOICE` and `MULTIPLE_CHOICE` questions objectively against answer keys, calculates percentage, sets `status: 'GRADED'`, and returns instant score.
- **Assignment Queueing**: Enforces `maxAttempts`, checks `dueDate` and `allowLate`, sets `status: 'SUBMITTED'`, and queues submission for mentor rubric evaluation.
- **Response (201 Created - Quiz)**:
```json
{
  "success": true,
  "message": "Quiz graded objectively! You scored 100/100.",
  "data": {
    "attemptNumber": 1,
    "status": "GRADED",
    "score": 100,
    "maxScore": 100,
    "gradedAt": "2026-11-22T21:00:00.000Z"
  }
}
```

### GET `/api/assessments/submissions/queue`
Reviewers and Mentors retrieve pending assignment attempts (`status: 'SUBMITTED'`).

### PATCH `/api/assessments/attempts/:attemptId/grade`
Mentors and Reviewers evaluate an assignment attempt using rubric criterion scores.
- **Request Body**:
```json
{
  "criterionScores": [
    { "criterionId": "crit-1", "score": 40, "feedback": "Flawless concurrency safety." },
    { "criterionId": "crit-2", "score": 28, "feedback": "P99 latency under 5ms." }
  ],
  "mentorFeedback": "Great job meeting all rubric requirements.",
  "status": "APPROVED"
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Attempt #1 graded successfully.",
  "data": { "score": 68, "status": "APPROVED" }
}
```

---

## 15. Competency Assessments & Personal Development Plans (`/api/competencies`, `/api/pdp`)

### POST `/api/competencies`
Mentors record multi-skill competency evaluations for interns across defined assessment periods.
- **Request Body**:
```json
{
  "userId": "intern-uuid",
  "periodLabel": "Sprint 1-2 Technical Evaluation",
  "skills": [
    { "skill": "PostgreSQL Schema Design", "score": 90, "maxScore": 100 },
    { "skill": "API Architecture", "score": 85, "maxScore": 100 }
  ],
  "overallScore": 88
}
```

### GET `/api/competencies/me`
Intern views their competency assessment history and skill ratings.

### POST `/api/pdp` & PATCH `/api/pdp/:id`
Intern creates and manages their Personal Development Plan and career milestones.
- **Request Body**:
```json
{
  "title": "Backend Engineering Career Acceleration",
  "targetRole": "Senior Backend Engineer",
  "goals": [
    { "id": "g1", "title": "Master Kafka", "category": "Architecture", "status": "IN_PROGRESS", "progress": 50 }
  ]
}
```

---

## 16. Audit Logs (`/api/audit-logs`)

Audit logs provide an immutable trail for all sensitive operations in the LMS (role changes, assignment updates, grading events, deletions).

### 16.1 List Audit Logs (`GET /api/audit-logs`)
- **Access**: Private (`ADMIN` / `view:audit_logs`)
- **Query Parameters**:
  - `page`: Page number (default: 1)
  - `limit`: Items per page (default: 20)
  - `action`: Filter by action (`ROLE_CHANGE`, `GRADE_CHANGE`, `USER_DELETED`, `COHORT_DELETED`, `ASSESSMENT_DELETED`, `SENSITIVE_UPDATE`)
  - `actorId`: UUID of user performing action
  - `search`: Keyword search across summary, action, or target type
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "audit-uuid-1",
          "actorId": "admin-uuid-1",
          "action": "ROLE_CHANGE",
          "targetType": "USER",
          "targetId": "intern-uuid-2",
          "summary": "Role for user intern@nvixion.io changed from INTERN to REVIEWER by Admin",
          "metadata": {
            "oldRole": "INTERN",
            "newRole": "REVIEWER"
          },
          "ipAddress": "127.0.0.1",
          "createdAt": "2026-11-23T18:25:00.000Z",
          "actor": {
            "id": "admin-uuid-1",
            "fullName": "Admin User",
            "email": "admin@nvixion.io",
            "role": "ADMIN"
          }
        }
      ],
      "pagination": {
        "total": 45,
        "page": 1,
        "limit": 20,
        "totalPages": 3
      }
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'ADMIN' role."
    }
    ```

---

## 17. Role & Permission Matrix (`/api/users/roles`)

### 17.1 Get Role Matrix (`GET /api/users/roles/matrix`)
- **Access**: Private (`ADMIN`)
- **Description**: Returns all roles, permission names, and the granular permission matrix.
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "roles": ["ADMIN", "MENTOR", "REVIEWER", "INTERN"],
        "permissions": {
          "MANAGE_USERS": "manage:users",
          "VIEW_USERS": "view:users",
          "MANAGE_CURRICULUM": "manage:curriculum",
          "REVIEW_MILESTONES": "review:milestones"
        },
        "matrix": {
          "ADMIN": ["manage:users", "view:users", "manage:curriculum", "review:milestones", "view:audit_logs"],
          "MENTOR": ["view:users", "manage:curriculum", "review:milestones", "view:reports"],
          "REVIEWER": ["view:milestones", "review:milestones", "view:reports"],
          "INTERN": ["complete:lessons", "submit:milestones"]
        }
      }
    }
    ```

### 17.2 Update User Role (`PATCH /api/users/:id/role`)
- **Access**: Private (`ADMIN`)
- **Request Body**:
  ```json
  {
    "role": "REVIEWER"
  }
  ```
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "message": "Role for user intern@nvixion.io updated to REVIEWER.",
      "data": {
        "id": "intern-uuid-2",
        "email": "intern@nvixion.io",
        "role": "REVIEWER"
      }
    }
    ```

---

## 18. Reviewer Inspection Overview (`/api/reviewers`)

### 18.1 Get Reviewer Overview (`GET /api/reviewers/overview`)
- **Access**: Private (`REVIEWER`, `MENTOR`, `ADMIN`)
- **Query Parameters**: `cohortId`, `trackId`, `search`
- **Description**: Read-only intern directory with real-time curriculum progress percentages, assessment scores, milestone sign-off statuses, and pending reviews count.
- **Responses**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "data": {
        "summary": {
          "totalInterns": 24,
          "totalPendingMilestones": 3,
          "totalPendingAssessments": 2,
          "averageCohortProgress": 65
        },
        "interns": [
          {
            "id": "intern-uuid-1",
            "fullName": "Jane Doe",
            "email": "jane@nvixion.io",
            "role": "INTERN",
            "cohort": { "id": "cohort-1", "name": "Alpha 2026" },
            "track": { "id": "track-1", "name": "BACKEND" },
            "primaryMentor": { "id": "mentor-1", "fullName": "Lead Mentor" },
            "progressPercentage": 78,
            "totalLessonsCompleted": 18,
            "assessmentAverageScore": 92.5,
            "assessmentAttemptsCount": 3,
            "milestones": {
              "total": 4,
              "achieved": 3,
              "pending": 1
            },
            "pendingReviewsCount": 1
          }
        ]
      }
    }
    ```
  - **403 Forbidden**:
    ```json
    {
      "success": false,
      "message": "Forbidden: Requires 'REVIEWER', 'MENTOR', or 'ADMIN' role."
    }
    ```

---

## 19. Cohort & Track Performance Reports (`/api/reports`)

### 19.1 Get Cohort Reports (`GET /api/reports/cohorts`)
- **Access**: Private (`ADMIN`, `MENTOR`, `REVIEWER`)
- **Query Parameters**:
  - `cohortId`: Filter to specific cohort UUID
  - `format`: Set to `csv` for downloadable spreadsheet export
- **JSON Response (`format=json` or omitted)**:
  - **200 OK**:
    ```json
    {
      "success": true,
      "totalCohorts": 2,
      "data": [
        {
          "cohortId": "cohort-uuid-1",
          "cohortName": "Alpha Cohort 2026",
          "enrolledInterns": 15,
          "averageCurriculumProgress": 72,
          "averageAssessmentScore": 86.4,
          "milestoneCompletionRate": 80,
          "capstoneStageProgress": {
            "totalStages": 5,
            "approvedStages": 3,
            "completionPercentage": 60
          },
          "tracks": [
            {
              "trackId": "track-uuid-1",
              "trackName": "BACKEND",
              "internCount": 15,
              "avgProgressPercentage": 72,
              "avgAssessmentScore": 86.4
            }
          ]
        }
      ]
    }
    ```
- **CSV Response (`format=csv`)**:
  - **Status**: `200 OK`
  - **Headers**:
    - `Content-Type: text/csv; charset=utf-8`
    - `Content-Disposition: attachment; filename="cohort-performance-report.csv"`
  - **Body Preview**:
    ```csv
    Cohort Name,Track,Enrolled Interns,Average Progress (%),Average Assessment Score,Milestone Completion Rate (%),Capstone Approved Stages
    "Alpha Cohort 2026","BACKEND",15,72,86.4,80,"3/5"
    ```

---

## 20. Automated Integration Test Suite

Run the full automated test suite:
```powershell
npm test
```

Or run targeted test suites:
```powershell
node --test --test-name-pattern="2\.|4\.|11\." tests/api.test.js
```

### Complete Test Coverage (12 Suites, 135+ Tests)
- **Suite 1: Health Check API**
- **Suite 2: Authentication & Token Lifecycle**
- **Suite 3: Request Validation & Global Error Handling**
- **Suite 4: Users, Cohorts & Tracks APIs**
- **Suite 5: Learning Paths, Modules, Lessons & Progress APIs**
- **Suite 6: Milestones & Submissions APIs**
- **Suite 7: Bulk CSV Intern Enrollment & User Assignments**
- **Suite 8: Notifications & Preferences APIs**
- **Suite 9: Capstone Workspace & 5-Stage Review Workflow APIs**
- **Suite 10: Advanced Features: Lessons, Assessments, Competencies & PDP APIs**
- **Suite 11: Assessment Enhancements, Audit Logs, Role Matrix, Reviewer Overview & Performance Reports**
- **Suite 12: Google Sign-In & Single Primary Mentor Enforcement APIs**

