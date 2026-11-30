const fs = require('fs');
const path = require('path');

const postmanPath = path.join(__dirname, '..', 'postman_collection.json');
const collection = JSON.parse(fs.readFileSync(postmanPath, 'utf8'));

// 1. In Users folder: add Role Matrix & Update Role
const usersFolder = collection.item.find((i) => i.name.includes('Users'));
if (usersFolder) {
  if (!usersFolder.item.some((i) => i.name.includes('Role Matrix'))) {
    usersFolder.item.push({
      name: 'Get Role Matrix',
      request: {
        method: 'GET',
        header: [{ key: 'Authorization', value: 'Bearer {{adminToken}}', type: 'text' }],
        url: {
          raw: '{{baseUrl}}/users/roles/matrix',
          host: ['{{baseUrl}}'],
          path: ['users', 'roles', 'matrix'],
        },
        description: 'Inspect complete system role & permission matrix',
      },
    });
  }

  if (!usersFolder.item.some((i) => i.name.includes('Update User Role'))) {
    usersFolder.item.push({
      name: 'Update User Role',
      request: {
        method: 'PATCH',
        header: [
          { key: 'Content-Type', value: 'application/json', type: 'text' },
          { key: 'Authorization', value: 'Bearer {{adminToken}}', type: 'text' },
        ],
        body: {
          mode: 'raw',
          raw: JSON.stringify({ role: 'REVIEWER' }, null, 2),
        },
        url: {
          raw: '{{baseUrl}}/users/{{userId}}/role',
          host: ['{{baseUrl}}'],
          path: ['users', '{{userId}}', 'role'],
        },
        description: 'Update user role and automatically log audit record',
      },
    });
  }
}

// 2. In Assessments folder: add Delete Assessment
const assessFolder = collection.item.find((i) => i.name.includes('Assessments'));
if (assessFolder) {
  if (!assessFolder.item.some((i) => i.name.includes('Delete Assessment'))) {
    assessFolder.item.push({
      name: 'Delete Assessment',
      request: {
        method: 'DELETE',
        header: [{ key: 'Authorization', value: 'Bearer {{adminToken}}', type: 'text' }],
        url: {
          raw: '{{baseUrl}}/assessments/{{assessmentId}}',
          host: ['{{baseUrl}}'],
          path: ['assessments', '{{assessmentId}}'],
        },
        description: 'Delete assessment by ID with audit logging',
      },
    });
  }
}

// 3. Add 11. Audit Logs, Reviewers & Reports
let folder11 = collection.item.find((i) => i.name.includes('11.'));
if (!folder11) {
  folder11 = {
    name: '11. Audit Logs, Reviewers & Reports',
    item: [
      {
        name: 'List Audit Logs',
        request: {
          method: 'GET',
          header: [{ key: 'Authorization', value: 'Bearer {{adminToken}}', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/audit-logs?page=1&limit=20',
            host: ['{{baseUrl}}'],
            path: ['audit-logs'],
            query: [
              { key: 'page', value: '1' },
              { key: 'limit', value: '20' },
            ],
          },
          description: 'Get paginated audit logs with actor and target context',
        },
      },
      {
        name: 'Filter Audit Logs by Action',
        request: {
          method: 'GET',
          header: [{ key: 'Authorization', value: 'Bearer {{adminToken}}', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/audit-logs?action=ROLE_CHANGE',
            host: ['{{baseUrl}}'],
            path: ['audit-logs'],
            query: [{ key: 'action', value: 'ROLE_CHANGE' }],
          },
          description: 'Filter audit logs by specific action type',
        },
      },
      {
        name: 'Get Reviewer Overview',
        request: {
          method: 'GET',
          header: [{ key: 'Authorization', value: 'Bearer {{reviewerToken}}', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/reviewers/overview',
            host: ['{{baseUrl}}'],
            path: ['reviewers', 'overview'],
          },
          description: 'Read-only intern directory with progress %, scores, milestones, and pending reviews count',
        },
      },
      {
        name: 'Get Cohort Performance Reports (JSON)',
        request: {
          method: 'GET',
          header: [{ key: 'Authorization', value: 'Bearer {{mentorToken}}', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/reports/cohorts',
            host: ['{{baseUrl}}'],
            path: ['reports', 'cohorts'],
          },
          description: 'Cohort-by-cohort and track-by-track performance metrics',
        },
      },
      {
        name: 'Export Cohort Performance Reports (CSV)',
        request: {
          method: 'GET',
          header: [{ key: 'Authorization', value: 'Bearer {{mentorToken}}', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/reports/cohorts?format=csv',
            host: ['{{baseUrl}}'],
            path: ['reports', 'cohorts'],
            query: [{ key: 'format', value: 'csv' }],
          },
          description: 'Downloadable CSV export of cohort performance metrics',
        },
      },
    ],
  };
  collection.item.push(folder11);
}

fs.writeFileSync(postmanPath, JSON.stringify(collection, null, 2), 'utf8');
console.log('✅ postman_collection.json updated successfully!');
