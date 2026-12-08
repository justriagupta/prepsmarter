import http from "node:http";

// Minimal Canvas LMS API for local tests.
//   node scripts/mock-canvas-server.mjs
// Token: mock-token. Swap it with MOCK_CANVAS_TOKEN if needed.
const PORT = Number(process.env.MOCK_CANVAS_PORT || 4445);
const BASE = `http://localhost:${PORT}`;
const TOKEN = process.env.MOCK_CANVAS_TOKEN || "mock-token";

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const courses = [
  { id: 101, name: "Biology 101", course_code: "BIO-101", workflow_state: "available" },
  { id: 202, name: "World History", course_code: "HIST-202", workflow_state: "available" },
];

const assignments = {
  101: [
    {
      id: 1001,
      name: "Lab report: osmosis",
      due_at: daysFromNow(2),
      html_url: `${BASE}/courses/101/assignments/1001`,
      published: true,
      workflow_state: "published",
      submission: null,
    },
    {
      id: 1002,
      name: "Cell quiz",
      due_at: daysFromNow(-2),
      html_url: `${BASE}/courses/101/assignments/1002`,
      published: true,
      workflow_state: "published",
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
  ],
  202: [
    {
      id: 2001,
      name: "Read chapter 5",
      due_at: null,
      html_url: `${BASE}/courses/202/assignments/2001`,
      published: true,
      workflow_state: "published",
      submission: null,
    },
  ],
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, BASE);

  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    return send(res, 401, { errors: [{ message: "Invalid access token" }] });
  }

  if (url.pathname === "/api/v1/users/self") {
    return send(res, 200, { id: 1, name: "Mock Student" });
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
