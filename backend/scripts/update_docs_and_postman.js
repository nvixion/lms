const fs = require('fs');
const path = require('path');

const postmanPath = path.join(__dirname, '..', 'postman_collection.json');
const collection = JSON.parse(fs.readFileSync(postmanPath, 'utf8'));

// 1. In Cohorts & Tracks, add Enroll CSV
const cohortsGroup = collection.item.find((i) => i.name.includes('Cohorts & Tracks'));
if (cohortsGroup) {
  const existing = cohortsGroup.item.find((it) => it.name.includes('Enroll CSV'));
  if (!existing) {
    cohortsGroup.item.push({
      name: "Bulk CSV Intern Enrollment",
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            rows: [
              {
                fullName: "Alice Intern",
                email: "alice@nvixion.com",
                trackCode: "BACKEND",
                mentorEmail: "mentor@nvixion.com"
              },
              {
                fullName: "Bob Designer",
                email: "bob@nvixion.com",
                trackCode: "UI_UX"
              }
            ]
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/cohorts/:id/enroll-csv",
          host: ["{{baseUrl}}"],
          path: ["cohorts", ":id", "enroll-csv"],
          variable: [{ key: "id", value: "cohort-uuid-here" }]
        }
      }
    });
  }
}

// 2. In Lessons, add search, bookmarks, comments
const curriculumGroup = collection.item.find((i) => i.name.includes('Learning Paths, Modules & Lessons'));
if (curriculumGroup) {
  curriculumGroup.item.push(
    {
      name: "Search Lessons",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/lessons?search=architecture",
          host: ["{{baseUrl}}"],
          path: ["lessons"],
          query: [{ key: "search", value: "architecture" }]
        }
      }
    },
    {
      name: "Toggle Lesson Bookmark",
      request: {
        method: "POST",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/lessons/:id/bookmark",
          host: ["{{baseUrl}}"],
          path: ["lessons", ":id", "bookmark"],
          variable: [{ key: "id", value: "lesson-uuid-here" }]
        }
      }
    },
    {
      name: "Get User Bookmarked Lessons",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/lessons/bookmarks/me",
          host: ["{{baseUrl}}"],
          path: ["lessons", "bookmarks", "me"]
        }
      }
    },
    {
      name: "Get Lesson Comments",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/lessons/:id/comments",
          host: ["{{baseUrl}}"],
          path: ["lessons", ":id", "comments"],
          variable: [{ key: "id", value: "lesson-uuid-here" }]
        }
      }
    },
    {
      name: "Add Lesson Comment",
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({ content: "Great deep dive into distributed transactions!" }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/lessons/:id/comments",
          host: ["{{baseUrl}}"],
          path: ["lessons", ":id", "comments"],
          variable: [{ key: "id", value: "lesson-uuid-here" }]
        }
      }
    }
  );
}

// 3. Add 7. Notifications & Preferences
collection.item.push({
  name: "7. Notifications & Preferences",
  item: [
    {
      name: "Get Notifications (with dynamic overdue & deadline check)",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/notifications?unreadOnly=true",
          host: ["{{baseUrl}}"],
          path: ["notifications"],
          query: [{ key: "unreadOnly", value: "true" }]
        }
      }
    },
    {
      name: "Mark Notification as Read",
      request: {
        method: "PATCH",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/notifications/:id/read",
          host: ["{{baseUrl}}"],
          path: ["notifications", ":id", "read"],
          variable: [{ key: "id", value: "notif-uuid-here" }]
        }
      }
    },
    {
      name: "Mark All Notifications as Read",
      request: {
        method: "PATCH",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/notifications/read-all",
          host: ["{{baseUrl}}"],
          path: ["notifications", "read-all"]
        }
      }
    },
    {
      name: "Get Notification Preferences",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/notifications/preferences",
          host: ["{{baseUrl}}"],
          path: ["notifications", "preferences"]
        }
      }
    },
    {
      name: "Update Notification Preferences",
      request: {
        method: "PATCH",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            mentorFeedback: true,
            reviewUpdates: true,
            overdueMilestones: true,
            upcomingDeadlines: true,
            emailDigest: false
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/notifications/preferences",
          host: ["{{baseUrl}}"],
          path: ["notifications", "preferences"]
        }
      }
    }
  ]
});

// 4. Add 8. Capstone Workspaces & 5-Stage Review
collection.item.push({
  name: "8. Capstones",
  item: [
    {
      name: "List Capstones",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/capstones",
          host: ["{{baseUrl}}"],
          path: ["capstones"]
        }
      }
    },
    {
      name: "Get Cohort Capstone (Auto-seed if missing)",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/capstones/cohort/:cohortId",
          host: ["{{baseUrl}}"],
          path: ["capstones", "cohort", ":cohortId"],
          variable: [{ key: "cohortId", value: "cohort-uuid-here" }]
        }
      }
    },
    {
      name: "Get Capstone Workspace by ID",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/capstones/:id",
          host: ["{{baseUrl}}"],
          path: ["capstones", ":id"],
          variable: [{ key: "id", value: "capstone-uuid-here" }]
        }
      }
    },
    {
      name: "Create Capstone Workspace",
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            cohortId: "cohort-uuid-here",
            title: "Winter Cohort Capstone Project",
            projectScope: "Build an enterprise learning management and talent assessment system."
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/capstones",
          host: ["{{baseUrl}}"],
          path: ["capstones"]
        }
      }
    },
    {
      name: "Submit Capstone Stage Deliverable",
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            artifactUrl: "https://docs.nvixion.io/prd/v1",
            notes: "Finalized requirements specification and architectural diagrams."
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/capstones/:id/stages/PRD_SIGNOFF/submit",
          host: ["{{baseUrl}}"],
          path: ["capstones", ":id", "stages", "PRD_SIGNOFF", "submit"],
          variable: [{ key: "id", value: "capstone-uuid-here" }]
        }
      }
    },
    {
      name: "Review Capstone Stage",
      request: {
        method: "PATCH",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            status: "APPROVED",
            score: 95,
            feedback: "Outstanding work on user stories and system boundaries."
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/capstones/:id/stages/PRD_SIGNOFF/review",
          host: ["{{baseUrl}}"],
          path: ["capstones", ":id", "stages", "PRD_SIGNOFF", "review"],
          variable: [{ key: "id", value: "capstone-uuid-here" }]
        }
      }
    }
  ]
});

// 5. Add 9. Assessments & Quizzes
collection.item.push({
  name: "9. Assessments & Quizzes",
  item: [
    {
      name: "List Assessments",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/assessments",
          host: ["{{baseUrl}}"],
          path: ["assessments"]
        }
      }
    },
    {
      name: "Get Assessment by ID",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/assessments/:id",
          host: ["{{baseUrl}}"],
          path: ["assessments", ":id"],
          variable: [{ key: "id", value: "assessment-uuid-here" }]
        }
      }
    },
    {
      name: "Submit Assessment (Quiz Auto-Grading or Assignment)",
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            answers: { q1: "Serializable", q2: ["GET", "PUT", "DELETE"] },
            fileUrl: "https://github.com/nvixion/my-repo",
            notes: "Completed all test requirements."
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/assessments/:id/submit",
          host: ["{{baseUrl}}"],
          path: ["assessments", ":id", "submit"],
          variable: [{ key: "id", value: "assessment-uuid-here" }]
        }
      }
    },
    {
      name: "Get User Attempts for Assessment",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/assessments/:id/attempts/me",
          host: ["{{baseUrl}}"],
          path: ["assessments", ":id", "attempts", "me"],
          variable: [{ key: "id", value: "assessment-uuid-here" }]
        }
      }
    },
    {
      name: "Pending Assignment Submissions Queue",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/assessments/submissions/queue",
          host: ["{{baseUrl}}"],
          path: ["assessments", "submissions", "queue"]
        }
      }
    },
    {
      name: "Grade Assignment with Rubric Criteria",
      request: {
        method: "PATCH",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            criterionScores: [
              { criterionId: "crit-1", score: 40, feedback: "Excellent concurrency safety." },
              { criterionId: "crit-2", score: 28, feedback: "P99 under 6ms." }
            ],
            mentorFeedback: "Great job meeting all rubric requirements.",
            status: "APPROVED"
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/assessments/attempts/:attemptId/grade",
          host: ["{{baseUrl}}"],
          path: ["assessments", "attempts", ":attemptId", "grade"],
          variable: [{ key: "attemptId", value: "attempt-uuid-here" }]
        }
      }
    }
  ]
});

// 6. Add 10. Competencies & PDP
collection.item.push({
  name: "10. Competencies & PDP",
  item: [
    {
      name: "Get My Competencies",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/competencies/me",
          host: ["{{baseUrl}}"],
          path: ["competencies", "me"]
        }
      }
    },
    {
      name: "Record Competency Assessment",
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            userId: "intern-uuid-here",
            periodLabel: "Sprint 1-2 Technical Evaluation",
            skills: [
              { skill: "PostgreSQL Database Design", score: 90, maxScore: 100 },
              { skill: "API Architecture", score: 88, maxScore: 100 }
            ],
            overallScore: 89
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/competencies",
          host: ["{{baseUrl}}"],
          path: ["competencies"]
        }
      }
    },
    {
      name: "Get My PDP",
      request: {
        method: "GET",
        header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }],
        url: {
          raw: "{{baseUrl}}/pdp/me",
          host: ["{{baseUrl}}"],
          path: ["pdp", "me"]
        }
      }
    },
    {
      name: "Create Personal Development Plan",
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            title: "Senior Backend Career Acceleration",
            targetRole: "Senior Backend Engineer",
            goals: [
              { id: "g1", title: "Master Kafka Streaming", category: "Architecture", status: "IN_PROGRESS", progress: 50 }
            ]
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/pdp",
          host: ["{{baseUrl}}"],
          path: ["pdp"]
        }
      }
    },
    {
      name: "Update PDP Goal Progress",
      request: {
        method: "PATCH",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{accessToken}}" }
        ],
        body: {
          mode: "raw",
          raw: JSON.stringify({
            goals: [
              { id: "g1", title: "Master Kafka Streaming", category: "Architecture", status: "COMPLETED", progress: 100 }
            ]
          }, null, 2)
        },
        url: {
          raw: "{{baseUrl}}/pdp/:id",
          host: ["{{baseUrl}}"],
          path: ["pdp", ":id"],
          variable: [{ key: "id", value: "pdp-uuid-here" }]
        }
      }
    }
  ]
});

fs.writeFileSync(postmanPath, JSON.stringify(collection, null, 2));
console.log('✅ postman_collection.json updated successfully!');
