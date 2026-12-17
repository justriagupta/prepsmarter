import http from "node:http";

// Minimal Canvas LMS API for local tests.
//   node scripts/mock-canvas-server.mjs
// Token: mock-token. Swap it with MOCK_CANVAS_TOKEN if needed.
const PORT = Number(process.env.MOCK_CANVAS_PORT || 4445);
const BASE = `http://localhost:${PORT}`;
const TOKEN = process.env.MOCK_CANVAS_TOKEN || "mock-token";

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

let currentToken = TOKEN;
let tokenExpiresAt = daysFromNow(2);

const courses = [
  {
    id: 101,
    name: "Biology 101",
    course_code: "BIO-101",
    workflow_state: "available",
    enrollments: [
      {
        type: "StudentEnrollment",
        grades: {
          current_score: 94.5,
          current_grade: "A",
          final_score: 94.5,
          final_grade: "A",
        },
      },
    ],
  },
  {
    id: 202,
    name: "World History",
    course_code: "HIST-202",
    workflow_state: "available",
    enrollments: [
      {
        type: "StudentEnrollment",
        grades: {
          current_score: 87.3,
          current_grade: null,
          final_score: 87.3,
          final_grade: null,
        },
      },
    ],
  },
];

const assignments = {
  101: [
    {
      id: 1001,
      name: "Lab report: osmosis",
      description:
        '<p>Write a <strong>full lab report</strong> about osmosis.</p><script>alert("xss")</script><ul><li>Include your hypothesis</li><li>Show your data table</li></ul>',
      due_at: daysFromNow(2),
      html_url: `${BASE}/courses/101/assignments/1001`,
      published: true,
      workflow_state: "published",
      points_possible: 50,
      grading_type: "points",
      submission: null,
    },
    {
      id: 1002,
      name: "Cell quiz",
      description: "<p>Short quiz on <b>cell structure</b>.</p>",
      due_at: daysFromNow(-2),
      html_url: `${BASE}/courses/101/assignments/1002`,
      published: true,
      workflow_state: "published",
      points_possible: 20,
      grading_type: "points",
      submission: { submitted_at: daysFromNow(-1), workflow_state: "submitted" },
    },
    {
      id: 1003,
      name: "Hidden draft assignment",
      due_at: null,
      html_url: `${BASE}/courses/101/assignments/1003`,
      published: false,
      workflow_state: "unpublished",
      submission: null,
    },
    {
      id: 1004,
      name: "Unit 9 final project",
      description: "<p>Build a model of a cell.</p>",
      due_at: daysFromNow(90),
      html_url: `${BASE}/courses/101/assignments/1004`,
      published: true,
      workflow_state: "published",
      points_possible: 100,
      grading_type: "points",
      submission: null,
    },
    {
      id: 1005,
      name: "Old missing worksheet",
      due_at: daysFromNow(-30),
      html_url: `${BASE}/courses/101/assignments/1005`,
      published: true,
      workflow_state: "published",
      submission: null,
    },
    {
      id: 1006,
      name: "Old completed essay",
      description: "<p>Write an essay about cell division.</p>",
      due_at: daysFromNow(-60),
      html_url: `${BASE}/courses/101/assignments/1006`,
      published: true,
      workflow_state: "published",
      points_possible: 25,
      grading_type: "points",
      submission: { submitted_at: daysFromNow(-50), workflow_state: "submitted" },
    },
  ],
  202: [
    {
      id: 2001,
      name: "Read chapter 5",
      description: "<p>Skim the chapter and take notes on key terms.</p>",
      due_at: null,
      html_url: `${BASE}/courses/202/assignments/2001`,
      published: true,
      workflow_state: "published",
      points_possible: 10,
      grading_type: "points",
      submission: null,
    },
  ],
};

const submissions = {
  101: [
    {
      assignment_id: 1001,
      submitted_at: null,
      workflow_state: "unsubmitted",
      score: null,
      grade: null,
      submission_comments: [],
    },
    {
      assignment_id: 1002,
      submitted_at: daysFromNow(-1),
      workflow_state: "graded",
      score: 18,
      grade: "18",
      submission_comments: [
        {
          id: 501,
          author_name: "Ms. Rivera",
          comment: "<p>Nice work on <em>mitosis</em>!</p>",
          created_at: daysFromNow(-1),
        },
        {
          id: 502,
          author_name: "Ms. Rivera",
          comment: "Remember to label diagrams next time.",
          created_at: daysFromNow(-1),
        },
      ],
    },
    {
      assignment_id: 1006,
      submitted_at: daysFromNow(-50),
      workflow_state: "graded",
      score: 24,
      grade: "24",
      submission_comments: [
        {
          id: 503,
          author_name: "Ms. Rivera",
          comment: "Great essay.",
          created_at: daysFromNow(-49),
        },
      ],
    },
  ],
  202: [
    {
      assignment_id: 2001,
      submitted_at: null,
      workflow_state: "unsubmitted",
      score: null,
      grade: null,
      submission_comments: [],
    },
  ],
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(raw || "{}"));
      } catch {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE);

  if (req.headers.authorization !== `Bearer ${currentToken}`) {
    return send(res, 401, { errors: [{ message: "Invalid access token" }] });
  }

  if (url.pathname === "/api/v1/users/self") {
    return send(res, 200, { id: 1, name: "Mock Student" });
  }

  if (url.pathname.startsWith("/api/v1/users/self/tokens/") && req.method === "GET") {
    return send(res, 200, {
      expires_at: tokenExpiresAt,
      scopes: [],
      workflow_state: "active",
      token_hint: url.pathname.split("/").pop(),
    });
  }

  if (url.pathname === "/api/v1/users/self/tokens" && req.method === "POST") {
    const body = await readBody(req);
    currentToken = `rotated~${Math.random().toString(36).slice(2)}`;
    tokenExpiresAt = body?.token?.expires_at ?? daysFromNow(30);
    // Canvas currently sends visible_token; keep token absent to exercise the fallback.
    return send(res, 200, {
      visible_token: currentToken,
      expires_at: tokenExpiresAt,
      scopes: [],
      workflow_state: "active",
    });
  }

  if (url.pathname === "/api/v1/courses") {
    const page = Number(url.searchParams.get("page") || "1");
    if (page === 1) {
      // Exercise the Link-header pagination path.
      return send(res, 200, [courses[0]], {
        Link: `<${BASE}/api/v1/courses?page=2&per_page=100>; rel="next"`,
      });
    }
    return send(res, 200, [courses[1]]);
  }

  const submissionsMatch = url.pathname.match(
    /^\/api\/v1\/courses\/(\d+)\/students\/submissions$/,
  );
  if (submissionsMatch) {
    const courseId = Number(submissionsMatch[1]);
    if (!assignments[courseId]) {
      return send(res, 404, { errors: [{ message: "Course not found" }] });
    }
    return send(res, 200, submissions[courseId] ?? []);
  }

  const match = url.pathname.match(/^\/api\/v1\/courses\/(\d+)\/assignments$/);
  if (match) {
    const courseId = Number(match[1]);
    const list = assignments[courseId];
    if (!list) return send(res, 404, { errors: [{ message: "Course not found" }] });
    return send(res, 200, list);
  }

  return send(res, 404, { errors: [{ message: "Not found" }] });
});

server.listen(PORT, () => {
  console.log(`Mock Canvas listening on ${BASE} (token: ${TOKEN})`);
});
