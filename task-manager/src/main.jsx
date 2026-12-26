import { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const levels = ['low', 'medium', 'high'];

async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed.'), { status: res.status });
  return data;
}

function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const label = mode === 'login' ? 'Log in' : 'Sign up';
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const data = await api('/auth/' + mode, 'POST', Object.fromEntries(new FormData(e.target)));
      localStorage.setItem('token', data.token);
      onLogin();
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  return (
    <main className="auth">
      <h1>Task manager</h1>
      <form onSubmit={submit}>
        <input name="email" type="email" placeholder="Email" aria-label="Email" required />
        <input name="password" type="password" placeholder="Password" aria-label="Password" minLength="8" required />
        <button className="primary" disabled={busy}>{label}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <button className="link" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}>
        {mode === 'login' ? 'Create an account' : 'I already have an account'}
      </button>
    </main>
  );
}

const Priority = (props) => (
  <select aria-label="Priority" {...props}>
    {props.all && <option value="">Any priority</option>}
    {levels.map((l) => <option key={l} value={l}>{l[0].toUpperCase() + l.slice(1)}</option>)}
  </select>
);

function Tasks({ onLogout }) {
  const [tasks, setTasks] = useState(null);
  const [filter, setFilter] = useState({ status: '', priority: '', search: '' });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const handle = useCallback((err) => (err.status === 401 ? onLogout() : setError(err.message)), [onLogout]);
  const load = useCallback(
    () => api('/tasks?' + new URLSearchParams(filter)).then(setTasks).catch(handle),
    [filter, handle]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const run = async (...args) => {
    setError('');
    try { await api(...args); await load(); return true; } catch (err) { handle(err); return false; }
  };
  async function add(e) {
    e.preventDefault();
    const form = e.target;
    if (await run('/tasks', 'POST', Object.fromEntries(new FormData(form)))) form.reset();
  }
  async function save(e) {
    e.preventDefault();
    if (await run('/tasks/' + editing, 'PATCH', Object.fromEntries(new FormData(e.target)))) setEditing(null);
  }
  const change = (key) => (e) => setFilter({ ...filter, [key]: e.target.value });

  return (
    <main>
      <header><h1>Your tasks</h1><button className="link" onClick={onLogout}>Log out</button></header>
      <form className="row" onSubmit={add}>
        <input name="title" placeholder="What needs doing?" aria-label="New task" maxLength="200" required />
        <Priority name="priority" defaultValue="medium" />
        <button className="primary">Add task</button>
      </form>
      <div className="row filters">
        <input type="search" placeholder="Search" aria-label="Search" value={filter.search} onChange={change('search')} />
        <select aria-label="Status" value={filter.status} onChange={change('status')}>
          <option value="">Any status</option><option value="open">Open</option><option value="done">Done</option>
        </select>
        <Priority all value={filter.priority} onChange={change('priority')} />
      </div>
      {error && <p role="alert">{error}</p>}
      {!tasks ? <p>Loading tasks…</p> : !tasks.length ? <p>No tasks to show. Add one or change the filters.</p> : (
        <ul>
          {tasks.map((t) => (
            <li key={t._id} className={t.priority + (t.done ? ' done' : '')}>
              {editing === t._id ? (
                <form className="row" onSubmit={save}>
                  <input name="title" defaultValue={t.title} aria-label="Title" maxLength="200" required autoFocus />
                  <Priority name="priority" defaultValue={t.priority} />
                  <button>Save</button>
                  <button type="button" onClick={() => setEditing(null)}>Cancel</button>
                </form>
              ) : (
                <>
                  <input type="checkbox" checked={t.done} aria-label={'Done: ' + t.title}
                    onChange={() => run('/tasks/' + t._id, 'PATCH', { done: !t.done })} />
                  <span>{t.title}<small>{t.priority} priority</small></span>
                  <button onClick={() => setEditing(t._id)}>Edit</button>
                  <button onClick={() => confirm('Delete this task?') && run('/tasks/' + t._id, 'DELETE')}>Delete</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem('token'));
  const logout = useCallback(() => { localStorage.removeItem('token'); setLoggedIn(false); }, []);
  return loggedIn ? <Tasks onLogout={logout} /> : <Auth onLogin={() => setLoggedIn(true)} />;
}

createRoot(document.getElementById('root')).render(<App />);
