/**
 * Rich, realistic sample dataset for CS-401 Capstone Project:
 * "SmartCampus Course & Room Scheduler"
 * Demonstrates distinct engineering behaviors:
 *  - Core Architect (high logic impact + blocker resolution)
 *  - Coordinator (high PR review + chat facilitation)
 *  - Documentation Lead (specs, API docs, onboarding)
 *  - Boilerplate-Heavy / Steady Contributor (high formatting vs logic ratio)
 *  - At-Risk / Low Activity (82% commits dumped 2 hours before final deadline)
 */

export const SAMPLE_PROJECT_INPUT = {
  projectName: 'CS-401 Capstone: SmartCampus Course Scheduler',
  courseCode: 'CS-401 Software Engineering',
  repoUrl: 'https://github.com/cs401-fall/smartcampus-scheduler',
  deadline: '2026-11-20T23:59:00Z',
  members: [
    { id: 'm1', name: 'Aarav Mehta', handle: 'aarav-m', email: 'aarav.m@university.edu' },
    { id: 'm2', name: 'Priya Nair', handle: 'priya-nair', email: 'priya.n@university.edu' },
    { id: 'm3', name: 'Elena Rostova', handle: 'elena-r', email: 'elena.r@university.edu' },
    { id: 'm4', name: 'Marcus Vance', handle: 'mvance99', email: 'marcus.v@university.edu' },
    { id: 'm5', name: 'Devon Brooks', handle: 'devon-b', email: 'devon.b@university.edu' },
  ],
  chatLogsText: `timestamp,sender,reply_to,message
2026-10-02T10:15:00Z,priya-nair,,Kickoff! Let's split modules: Aarav on constraint solver & API, Priya on React state & calendar grid, Elena on schema docs & UI tests, Marcus on auth scaffolding, Devon on notifications.
2026-10-03T14:20:00Z,aarav-m,priya-nair,Sounds good. I pushed the initial Postgres schema and constraint solver prototype in PR #1.
2026-10-05T16:45:00Z,elena-r,aarav-m,Documented the ER diagram and endpoint contracts in docs/architecture.md so everyone has the payload format.
2026-10-09T11:30:00Z,priya-nair,,Blocked on CORS error between Vite dev server and Express API when posting schedule constraints.
2026-10-09T11:48:00Z,aarav-m,priya-nair,Resolved blocker: added explicit origin whitelist and credentials header in server/middleware/cors.js + updated .env.example.
2026-10-12T19:05:00Z,mvance99,,Ran prettier across src/ and updated package-lock.json.
2026-10-15T09:40:00Z,priya-nair,mvance99,Thanks Marcus, please keep formatting commits separate from auth middleware PRs so reviews stay readable.
2026-10-18T15:10:00Z,elena-r,,Tests are failing on room capacity conflict edge case — getting infinite loop when two labs overlap.
2026-10-18T15:42:00Z,aarav-m,elena-r,Fixed critical blocker: added cycle detection and memoized backtracking in solver/conflictGraph.js. Added 6 unit tests.
2026-10-22T18:00:00Z,priya-nair,,Sprint 2 checkpoint tomorrow at 2pm. @devon-b can you share status on the notification service?
2026-10-25T20:15:00Z,devon-b,priya-nair,Sorry busy with midterms, will catch up this week.
2026-10-28T13:12:00Z,elena-r,priya-nair,I drafted the midterm demo script and updated README setup steps with screenshots.
2026-11-01T16:30:00Z,mvance99,,Database migration script is throwing foreign key constraint errors on seed.
2026-11-01T17:05:00Z,aarav-m,mvance99,Resolved blocker: fixed seed insertion order for departments before courses and wrapped in a transaction.
2026-11-04T10:50:00Z,priya-nair,aarav-m,Reviewed PR #14 and verified the schedule export CSV works end-to-end. Merged!
2026-11-07T14:00:00Z,elena-r,priya-nair,Completed accessibility audit and updated user manual + API reference docs.
2026-11-10T21:15:00Z,priya-nair,,JWT refresh token expires immediately in staging — blocking integration tests.
2026-11-10T21:44:00Z,aarav-m,priya-nair,Resolved critical blocker: fixed milliseconds vs seconds mismatch in jwt.sign expiry config and added integration test.
2026-11-14T11:20:00Z,priya-nair,elena-r,Great catch on the API docs edge cases Elena! Tagged release candidate v0.9.
2026-11-16T17:30:00Z,mvance99,,Updated lint rules and reformatted test files.
2026-11-18T12:00:00Z,priya-nair,,48 hours to final submission! Everyone please freeze features and focus on PR reviews and final docs.
2026-11-19T16:10:00Z,elena-r,priya-nair,Finalized grading rubric appendix, architecture diagrams, and deployment guide.
2026-11-20T22:14:00Z,devon-b,priya-nair,Just pushed the notification templates and helper styles before deadline.`,

  docRevisionsText: `member,document,revisions,words_added,week,summary
elena-r,docs/architecture.md,14,1420,2,Authored system architecture overview and ER schema documentation
elena-r,README.md,11,980,4,Added local setup guide, environment setup, and demo walkthrough
elena-r,docs/api-reference.md,16,1650,6,Documented all 14 REST endpoints, request schemas, and error codes
elena-r,docs/user-manual.md,9,1120,8,Completed professor & student user manual with screenshots
priya-nair,docs/sprint-plan.md,8,640,1,Created sprint milestones, task ownership matrix, and testing checklist
priya-nair,docs/qa-report.md,7,590,7,Documented end-to-end integration test results and bug triage
aarav-m,docs/solver-design.md,6,720,3,Explained backtracking CSP heuristic and time complexity guarantees
mvance99,docs/changelog.md,3,180,6,Added formatting notes and lint configuration summary
devon-b,docs/notifications.md,1,95,8,Brief stub added 2 hours before submission`,

  commits: [
    // Aarav Mehta (m1) - Core Architect: consistent across W1-W8, high logic commits
    { id: 'c101', author: 'aarav-m', week: 1, timestamp: '2026-10-03T14:10:00Z', message: 'feat: initial Postgres schema and course constraint model', filesChanged: 7, additions: 340, deletions: 12, isTrivial: false },
    { id: 'c102', author: 'aarav-m', week: 1, timestamp: '2026-10-05T18:20:00Z', message: 'feat: implement CSP backtracking core solver', filesChanged: 4, additions: 285, deletions: 18, isTrivial: false },
    { id: 'c103', author: 'aarav-m', week: 2, timestamp: '2026-10-09T11:45:00Z', message: 'fix: CORS middleware whitelist and env validation', filesChanged: 3, additions: 68, deletions: 14, isTrivial: false },
    { id: 'c104', author: 'aarav-m', week: 2, timestamp: '2026-10-11T16:05:00Z', message: 'feat: REST endpoints for room allocation & conflict check', filesChanged: 5, additions: 290, deletions: 22, isTrivial: false },
    { id: 'c105', author: 'aarav-m', week: 3, timestamp: '2026-10-18T15:38:00Z', message: 'fix: cycle detection & memoization in conflictGraph solver', filesChanged: 3, additions: 175, deletions: 44, isTrivial: false },
    { id: 'c106', author: 'aarav-m', week: 3, timestamp: '2026-10-20T12:15:00Z', message: 'test: add 12 solver edge-case unit tests', filesChanged: 2, additions: 210, deletions: 8, isTrivial: false },
    { id: 'c107', author: 'aarav-m', week: 4, timestamp: '2026-10-26T14:30:00Z', message: 'refactor: extract weighted room preference scoring engine', filesChanged: 4, additions: 195, deletions: 110, isTrivial: false },
    { id: 'c108', author: 'aarav-m', week: 5, timestamp: '2026-11-01T17:02:00Z', message: 'fix: transactional seed order for department FK constraints', filesChanged: 2, additions: 88, deletions: 31, isTrivial: false },
    { id: 'c109', author: 'aarav-m', week: 6, timestamp: '2026-11-06T19:40:00Z', message: 'feat: batch CSV schedule import parser and validator', filesChanged: 4, additions: 260, deletions: 15, isTrivial: false },
    { id: 'c110', author: 'aarav-m', week: 6, timestamp: '2026-11-10T21:40:00Z', message: 'fix: JWT expiry seconds mismatch and refresh rotation', filesChanged: 3, additions: 94, deletions: 19, isTrivial: false },
    { id: 'c111', author: 'aarav-m', week: 7, timestamp: '2026-11-13T15:00:00Z', message: 'perf: index room_slots table and cache solver lookups', filesChanged: 3, additions: 120, deletions: 28, isTrivial: false },
    { id: 'c112', author: 'aarav-m', week: 7, timestamp: '2026-11-15T11:20:00Z', message: 'chore: clean up unused debug logs in server', filesChanged: 2, additions: 6, deletions: 18, isTrivial: true },
    { id: 'c113', author: 'aarav-m', week: 8, timestamp: '2026-11-18T16:10:00Z', message: 'test: final regression suite for solver & auth APIs', filesChanged: 3, additions: 145, deletions: 10, isTrivial: false },
    { id: 'c114', author: 'aarav-m', week: 8, timestamp: '2026-11-19T14:00:00Z', message: 'chore: update minor lint spacing in solver config', filesChanged: 1, additions: 4, deletions: 4, isTrivial: true },

    // Priya Nair (m2) - Coordinator: balanced logic commits W1-W8
    { id: 'c201', author: 'priya-nair', week: 1, timestamp: '2026-10-03T11:00:00Z', message: 'feat: scaffold React Router and workspace layout shell', filesChanged: 6, additions: 230, deletions: 5, isTrivial: false },
    { id: 'c202', author: 'priya-nair', week: 2, timestamp: '2026-10-10T15:30:00Z', message: 'feat: interactive weekly timetable grid with drag-drop slots', filesChanged: 5, additions: 310, deletions: 20, isTrivial: false },
    { id: 'c203', author: 'priya-nair', week: 3, timestamp: '2026-10-17T13:20:00Z', message: 'feat: conflict warning modal and filter sidebar state', filesChanged: 4, additions: 185, deletions: 24, isTrivial: false },
    { id: 'c204', author: 'priya-nair', week: 4, timestamp: '2026-10-24T17:45:00Z', message: 'feat: integrate solver API hook with optimistic UI updates', filesChanged: 3, additions: 160, deletions: 35, isTrivial: false },
    { id: 'c205', author: 'priya-nair', week: 5, timestamp: '2026-11-02T10:15:00Z', message: 'fix: timezone offset rendering bug on Monday 8am blocks', filesChanged: 2, additions: 54, deletions: 18, isTrivial: false },
    { id: 'c206', author: 'priya-nair', week: 6, timestamp: '2026-11-08T16:40:00Z', message: 'feat: CSV schedule export button and print stylesheet', filesChanged: 3, additions: 140, deletions: 12, isTrivial: false },
    { id: 'c207', author: 'priya-nair', week: 7, timestamp: '2026-11-14T11:00:00Z', message: 'test: Cypress-style integration checks for booking flow', filesChanged: 3, additions: 135, deletions: 9, isTrivial: false },
    { id: 'c208', author: 'priya-nair', week: 7, timestamp: '2026-11-15T18:05:00Z', message: 'style: align tailwind spacing on header toolbar', filesChanged: 2, additions: 12, deletions: 10, isTrivial: true },
    { id: 'c209', author: 'priya-nair', week: 8, timestamp: '2026-11-18T11:30:00Z', message: 'fix: handle empty department filter state gracefully', filesChanged: 2, additions: 42, deletions: 8, isTrivial: false },
    { id: 'c210', author: 'priya-nair', week: 8, timestamp: '2026-11-19T10:15:00Z', message: 'chore: bump version 1.0.0 release tag', filesChanged: 1, additions: 2, deletions: 2, isTrivial: true },

    // Elena Rostova (m3) - Documentation Lead + steady frontend/test logic
    { id: 'c301', author: 'elena-r', week: 1, timestamp: '2026-10-05T16:30:00Z', message: 'docs: architecture.md ER diagrams and API contract', filesChanged: 2, additions: 210, deletions: 0, isTrivial: false },
    { id: 'c302', author: 'elena-r', week: 2, timestamp: '2026-10-11T14:20:00Z', message: 'feat: room capacity badge and accessibility ARIA labels', filesChanged: 4, additions: 125, deletions: 14, isTrivial: false },
    { id: 'c303', author: 'elena-r', week: 3, timestamp: '2026-10-18T15:00:00Z', message: 'test: add overlapping lab conflict reproduction fixture', filesChanged: 2, additions: 96, deletions: 6, isTrivial: false },
    { id: 'c304', author: 'elena-r', week: 4, timestamp: '2026-10-28T13:05:00Z', message: 'docs: comprehensive README setup and demo script', filesChanged: 3, additions: 185, deletions: 22, isTrivial: false },
    { id: 'c305', author: 'elena-r', week: 5, timestamp: '2026-11-03T12:40:00Z', message: 'feat: departmental summary stats card component', filesChanged: 3, additions: 140, deletions: 18, isTrivial: false },
    { id: 'c306', author: 'elena-r', week: 6, timestamp: '2026-11-07T13:55:00Z', message: 'docs: full REST API reference and error catalog', filesChanged: 2, additions: 260, deletions: 12, isTrivial: false },
    { id: 'c307', author: 'elena-r', week: 7, timestamp: '2026-11-12T17:15:00Z', message: 'style: fix typo in empty state copy', filesChanged: 1, additions: 3, deletions: 3, isTrivial: true },
    { id: 'c308', author: 'elena-r', week: 8, timestamp: '2026-11-19T16:05:00Z', message: 'docs: final user manual and deployment checklist', filesChanged: 3, additions: 220, deletions: 10, isTrivial: false },

    // Marcus Vance (m4) - High commit count, mostly formatting/boilerplate
    { id: 'c401', author: 'mvance99', week: 2, timestamp: '2026-10-10T18:00:00Z', message: 'feat: basic login form UI and input validation', filesChanged: 3, additions: 115, deletions: 8, isTrivial: false },
    { id: 'c402', author: 'mvance99', week: 2, timestamp: '2026-10-12T19:00:00Z', message: 'style: run prettier formatting across client/src', filesChanged: 24, additions: 420, deletions: 418, isTrivial: true },
    { id: 'c403', author: 'mvance99', week: 3, timestamp: '2026-10-16T20:10:00Z', message: 'chore: update package-lock.json and eslintrc', filesChanged: 2, additions: 310, deletions: 290, isTrivial: true },
    { id: 'c404', author: 'mvance99', week: 4, timestamp: '2026-10-25T15:40:00Z', message: 'feat: password hash helper and role guard middleware', filesChanged: 3, additions: 130, deletions: 16, isTrivial: false },
    { id: 'c405', author: 'mvance99', week: 4, timestamp: '2026-10-26T11:20:00Z', message: 'style: fix semicolon and trailing comma lint warnings', filesChanged: 11, additions: 45, deletions: 45, isTrivial: true },
    { id: 'c406', author: 'mvance99', week: 5, timestamp: '2026-11-01T16:25:00Z', message: 'chore: seed data JSON boilerplate adjustments', filesChanged: 2, additions: 60, deletions: 55, isTrivial: true },
    { id: 'c407', author: 'mvance99', week: 5, timestamp: '2026-11-03T19:10:00Z', message: 'style: reorder imports alphabetically', filesChanged: 9, additions: 38, deletions: 38, isTrivial: true },
    { id: 'c408', author: 'mvance99', week: 6, timestamp: '2026-11-09T14:50:00Z', message: 'feat: user profile settings modal', filesChanged: 2, additions: 98, deletions: 14, isTrivial: false },
    { id: 'c409', author: 'mvance99', week: 7, timestamp: '2026-11-16T17:25:00Z', message: 'style: reformat test files with 2-space indent', filesChanged: 8, additions: 190, deletions: 190, isTrivial: true },
    { id: 'c410', author: 'mvance99', week: 7, timestamp: '2026-11-17T09:15:00Z', message: 'chore: remove commented out boilerplate lines', filesChanged: 4, additions: 4, deletions: 32, isTrivial: true },
    { id: 'c411', author: 'mvance99', week: 8, timestamp: '2026-11-19T11:45:00Z', message: 'style: whitespace cleanup in CSS', filesChanged: 3, additions: 14, deletions: 14, isTrivial: true },

    // Devon Brooks (m5) - At-Risk: 9 out of 11 commits (82%) dumped ~2 hours before deadline!
    { id: 'c501', author: 'devon-b', week: 4, timestamp: '2026-10-25T21:30:00Z', message: 'chore: create empty notifications folder', filesChanged: 1, additions: 8, deletions: 0, isTrivial: true },
    { id: 'c502', author: 'devon-b', week: 6, timestamp: '2026-11-09T23:10:00Z', message: 'wip: draft email template placeholder', filesChanged: 1, additions: 22, deletions: 0, isTrivial: true },
    { id: 'c503', author: 'devon-b', week: 8, timestamp: '2026-11-20T21:48:00Z', message: 'feat: notification toast helper', filesChanged: 2, additions: 64, deletions: 2, isTrivial: false },
    { id: 'c504', author: 'devon-b', week: 8, timestamp: '2026-11-20T21:55:00Z', message: 'style: copy CSS badge classes', filesChanged: 2, additions: 38, deletions: 4, isTrivial: true },
    { id: 'c505', author: 'devon-b', week: 8, timestamp: '2026-11-20T22:02:00Z', message: 'feat: email subject formatter util', filesChanged: 1, additions: 41, deletions: 0, isTrivial: false },
    { id: 'c506', author: 'devon-b', week: 8, timestamp: '2026-11-20T22:09:00Z', message: 'fix: typo in template string', filesChanged: 1, additions: 2, deletions: 2, isTrivial: true },
    { id: 'c507', author: 'devon-b', week: 8, timestamp: '2026-11-20T22:13:00Z', message: 'style: format notification file', filesChanged: 1, additions: 18, deletions: 18, isTrivial: true },
    { id: 'c508', author: 'devon-b', week: 8, timestamp: '2026-11-20T22:21:00Z', message: 'chore: add mock alert constants', filesChanged: 1, additions: 26, deletions: 0, isTrivial: true },
    { id: 'c509', author: 'devon-b', week: 8, timestamp: '2026-11-20T22:34:00Z', message: 'fix: missing export in toast helper', filesChanged: 1, additions: 3, deletions: 1, isTrivial: true },
    { id: 'c510', author: 'devon-b', week: 8, timestamp: '2026-11-20T22:45:00Z', message: 'docs: stub notifications.md', filesChanged: 1, additions: 14, deletions: 0, isTrivial: true },
    { id: 'c511', author: 'devon-b', week: 8, timestamp: '2026-11-20T22:52:00Z', message: 'chore: final whitespace fix', filesChanged: 1, additions: 2, deletions: 2, isTrivial: true },
  ],

  pullRequests: [
    { id: 'pr1', author: 'aarav-m', title: 'Core CSP Solver & Schema', reviewers: ['priya-nair', 'elena-r'], commentsCount: 6, week: 1 },
    { id: 'pr2', author: 'priya-nair', title: 'Weekly Timetable Grid UI', reviewers: ['aarav-m', 'elena-r'], commentsCount: 5, week: 2 },
    { id: 'pr3', author: 'mvance99', title: 'Auth Form & Prettier Pass', reviewers: ['priya-nair', 'aarav-m'], commentsCount: 4, week: 2 },
    { id: 'pr4', author: 'aarav-m', title: 'Conflict Graph Memoization', reviewers: ['priya-nair', 'elena-r'], commentsCount: 5, week: 3 },
    { id: 'pr5', author: 'elena-r', title: 'Accessibility & Conflict Fixtures', reviewers: ['priya-nair', 'aarav-m'], commentsCount: 4, week: 3 },
    { id: 'pr6', author: 'priya-nair', title: 'Solver API Integration Hook', reviewers: ['aarav-m', 'mvance99'], commentsCount: 4, week: 4 },
    { id: 'pr7', author: 'mvance99', title: 'Role Guard Middleware', reviewers: ['aarav-m', 'priya-nair'], commentsCount: 3, week: 4 },
    { id: 'pr8', author: 'aarav-m', title: 'Batch CSV Importer', reviewers: ['priya-nair', 'elena-r'], commentsCount: 4, week: 6 },
    { id: 'pr9', author: 'elena-r', title: 'API Reference & User Manual', reviewers: ['priya-nair', 'aarav-m'], commentsCount: 3, week: 6 },
    { id: 'pr10', author: 'priya-nair', title: 'CSV Export & QA Suite', reviewers: ['aarav-m', 'elena-r'], commentsCount: 4, week: 7 },
    { id: 'pr11', author: 'mvance99', title: 'Profile Settings Modal', reviewers: ['priya-nair'], commentsCount: 2, week: 7 },
    { id: 'pr12', author: 'devon-b', title: 'Notification Toast Helpers', reviewers: ['priya-nair'], commentsCount: 1, week: 8 },
  ],
};
