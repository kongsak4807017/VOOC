const API = 'http://localhost:5000/api/v1';

async function login(role, hospital = '', doctorId = '') {
  const res = await fetch(`${API}/auth/demo-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, hospital, doctorId })
  });
  if (!res.ok) throw new Error(`login failed: ${role}`);
  const json = await res.json();
  return json.accessToken;
}

async function call(path, token, init = {}) {
  const headers = new Headers(init.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${API}${path}`, { ...init, headers });
  return res.status;
}

async function main() {
  const nurse = await login('nurse', 'รพ.แม่จัน');
  const doctor = await login('doctor', '', 'DOC-001');
  const admin = await login('admin');

  const cases = [
    ['nurse can read patients', await call('/patients', nurse), 200],
    ['doctor cannot read patients', await call('/patients', doctor), 403],
    ['no token rejected', await call('/tasks', ''), 401],
    ['doctor cannot read audit logs', await call('/audit-logs', doctor), 403],
    ['admin can read audit logs', await call('/audit-logs', admin), 200]
  ];

  const failed = cases.filter(([, got, exp]) => got !== exp);
  for (const [name, got, exp] of cases) {
    console.log(`${name}: ${got} (expect ${exp})`);
  }
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
