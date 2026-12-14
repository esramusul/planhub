import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import fs from 'node:fs';
import { db } from './db.js';
import { signToken, authRequired } from './auth.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ==================== AUTH ====================
app.post('/api/auth/register', async (req, res) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const displayName = String(req.body.displayName || username).trim();
    const password = String(req.body.password || '');

    if (username.length < 3) {
      return res.status(400).json({ error: 'Kullanıcı adı en az 3 karakter olmalı.' });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: 'Şifre en az 4 karakter olmalı.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      return res.status(409).json({ error: 'Bu kullanıcı adı zaten alınmış.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare('INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)')
      .run(username, displayName, passwordHash);

    const user = { id: Number(result.lastInsertRowid), username, display_name: displayName };
    const token = signToken(user);

    res.status(201).json({
      token,
      user: { id: user.id, username: user.username, displayName: user.display_name },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Kayıt sırasında bir hata oluştu.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) {
      return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: { id: user.id, username: user.username, displayName: user.display_name },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Giriş sırasında bir hata oluştu.' });
  }
});

app.get('/api/auth/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

// ==================== HELPER ====================
function getProjectsWithTasks(userId) {
  const projects = db
    .prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC, id DESC')
    .all(userId);

  const tasks = db
    .prepare('SELECT * FROM project_tasks WHERE user_id = ? ORDER BY is_completed ASC, id ASC')
    .all(userId);

  const tasksByProject = new Map();
  for (const t of tasks) {
    if (!tasksByProject.has(t.project_id)) tasksByProject.set(t.project_id, []);
    tasksByProject.get(t.project_id).push({ ...t, is_completed: Boolean(t.is_completed) });
  }

  return projects.map((p) => {
    const pTasks = tasksByProject.get(p.id) || [];
    const total = pTasks.length;
    const completed = pTasks.filter((t) => t.is_completed).length;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { ...p, tasks: pTasks, totalTasks: total, completedTasks: completed, progress };
  });
}

// ==================== DASHBOARD ====================
app.get('/api/dashboard', authRequired, (req, res) => {
  const userId = req.user.id;
  const projects = getProjectsWithTasks(userId);
  const ideasCount = db.prepare('SELECT COUNT(*) as c FROM ideas WHERE user_id = ?').get(userId).c;
  const todos = db.prepare('SELECT * FROM todos WHERE user_id = ? ORDER BY is_completed ASC, id DESC').all(userId);
  const notesCount = db.prepare('SELECT COUNT(*) as c FROM notes WHERE user_id = ?').get(userId).c;

  const totalProjectTasks = projects.reduce((acc, p) => acc + p.totalTasks, 0);
  const completedProjectTasks = projects.reduce((acc, p) => acc + p.completedTasks, 0);
  const overallProgress =
    totalProjectTasks === 0 ? 0 : Math.round((completedProjectTasks / totalProjectTasks) * 100);

  res.json({
    stats: {
      totalProjects: projects.length,
      activeProjects: projects.filter((p) => p.status === 'active').length,
      completedProjects: projects.filter((p) => p.status === 'completed').length,
      totalProjectTasks,
      completedProjectTasks,
      overallProgress,
      ideasCount,
      pendingTodos: todos.filter((t) => !t.is_completed).length,
      notesCount,
    },
    recentProjects: projects.slice(0, 4),
    pendingTodos: todos.filter((t) => !t.is_completed).slice(0, 5),
  });
});

// ==================== PROJECTS ====================
app.get('/api/projects', authRequired, (req, res) => {
  res.json(getProjectsWithTasks(req.user.id));
});

app.post('/api/projects', authRequired, (req, res) => {
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const status = req.body.status || 'active';
  const priority = req.body.priority || 'medium';
  const color = req.body.color || '#6366f1';

  if (!title) return res.status(400).json({ error: 'Proje başlığı zorunludur.' });

  const result = db
    .prepare(
      'INSERT INTO projects (user_id, title, description, status, priority, color) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(req.user.id, title, description, status, priority, color);

  const created = getProjectsWithTasks(req.user.id).find((p) => p.id === Number(result.lastInsertRowid));
  res.status(201).json(created);
});

app.put('/api/projects/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?')
    .get(id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Proje bulunamadı.' });

  const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
  const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;
  const status = req.body.status || existing.status;
  const priority = req.body.priority || existing.priority;
  const color = req.body.color || existing.color;

  db.prepare(
    `UPDATE projects SET title = ?, description = ?, status = ?, priority = ?, color = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  ).run(title, description, status, priority, color, id, req.user.id);

  const updated = getProjectsWithTasks(req.user.id).find((p) => p.id === id);
  res.json(updated);
});

app.delete('/api/projects/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ ok: true });
});

// ==================== PROJECT TASKS ====================
app.post('/api/projects/:id/tasks', authRequired, (req, res) => {
  const projectId = Number(req.params.id);
  const title = String(req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Görev başlığı boş olamaz.' });

  const project = db
    .prepare('SELECT id FROM projects WHERE id = ? AND user_id = ?')
    .get(projectId, req.user.id);
  if (!project) return res.status(404).json({ error: 'Proje bulunamadı.' });

  const result = db
    .prepare('INSERT INTO project_tasks (project_id, user_id, title) VALUES (?, ?, ?)')
    .run(projectId, req.user.id, title);

  db.prepare("UPDATE projects SET updated_at = datetime('now') WHERE id = ?").run(projectId);

  const task = db.prepare('SELECT * FROM project_tasks WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ ...task, is_completed: Boolean(task.is_completed) });
});

app.patch('/api/tasks/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM project_tasks WHERE id = ? AND user_id = ?')
    .get(id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Görev bulunamadı.' });

  const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
  const isCompleted =
    req.body.is_completed !== undefined ? (req.body.is_completed ? 1 : 0) : existing.is_completed;

  db.prepare('UPDATE project_tasks SET title = ?, is_completed = ? WHERE id = ? AND user_id = ?').run(
    title,
    isCompleted,
    id,
    req.user.id
  );
  db.prepare("UPDATE projects SET updated_at = datetime('now') WHERE id = ?").run(existing.project_id);

  res.json({ ...existing, title, is_completed: Boolean(isCompleted) });
});

app.delete('/api/tasks/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM project_tasks WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ ok: true });
});

// ==================== IDEAS ====================
app.get('/api/ideas', authRequired, (req, res) => {
  const ideas = db
    .prepare('SELECT * FROM ideas WHERE user_id = ? ORDER BY rating DESC, id DESC')
    .all(req.user.id);
  res.json(ideas);
});

app.post('/api/ideas', authRequired, (req, res) => {
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const tags = String(req.body.tags || '').trim();
  const rating = Math.min(5, Math.max(1, Number(req.body.rating) || 3));

  if (!title) return res.status(400).json({ error: 'Fikir başlığı zorunludur.' });

  const result = db
    .prepare('INSERT INTO ideas (user_id, title, description, tags, rating) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, title, description, tags, rating);

  const idea = db.prepare('SELECT * FROM ideas WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json(idea);
});

app.put('/api/ideas/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM ideas WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Fikir bulunamadı.' });

  const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
  const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;
  const tags = req.body.tags !== undefined ? String(req.body.tags).trim() : existing.tags;
  const rating = req.body.rating !== undefined ? Math.min(5, Math.max(1, Number(req.body.rating))) : existing.rating;
  const status = req.body.status || existing.status;

  db.prepare(
    'UPDATE ideas SET title = ?, description = ?, tags = ?, rating = ?, status = ? WHERE id = ? AND user_id = ?'
  ).run(title, description, tags, rating, status, id, req.user.id);

  res.json(db.prepare('SELECT * FROM ideas WHERE id = ?').get(id));
});

app.delete('/api/ideas/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM ideas WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ ok: true });
});

app.post('/api/ideas/:id/convert', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const idea = db.prepare('SELECT * FROM ideas WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if (!idea) return res.status(404).json({ error: 'Fikir bulunamadı.' });

  const result = db
    .prepare('INSERT INTO projects (user_id, title, description, status, priority, color) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, idea.title, idea.description, 'active', 'medium', '#8b5cf6');

  db.prepare("UPDATE ideas SET status = 'converted' WHERE id = ?").run(id);

  const project = getProjectsWithTasks(req.user.id).find((p) => p.id === Number(result.lastInsertRowid));
  res.status(201).json(project);
});

// ==================== TODOS ====================
function getTodayLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

app.get('/api/todos/month', authRequired, (req, res) => {
  const month = String(req.query.month || getTodayLocal().slice(0, 7)); // YYYY-MM
  const rows = db
    .prepare(
      `SELECT due_date, COUNT(*) as total, SUM(CASE WHEN is_completed = 0 THEN 1 ELSE 0 END) as pending
       FROM todos
       WHERE user_id = ? AND due_date LIKE ?
       GROUP BY due_date`
    )
    .all(req.user.id, `${month}-%`);

  const summary = {};
  for (const r of rows) {
    if (r.due_date) {
      summary[r.due_date] = { total: r.total, pending: r.pending };
    }
  }
  res.json(summary);
});

app.get('/api/todos', authRequired, (req, res) => {
  const today = getTodayLocal();
  const targetDate = String(req.query.date || today).slice(0, 10);

  let rows;
  if (targetDate === today) {
    // Bugün: bugünün görevleri + önceki günlerden tamamlanmayıp sarkanlar
    rows = db
      .prepare(
        `SELECT * FROM todos
         WHERE user_id = ?
           AND (
             due_date = ?
             OR (is_completed = 0 AND (due_date IS NULL OR due_date < ?))
             OR (is_completed = 1 AND completed_at = ?)
           )
         ORDER BY is_completed ASC, id DESC`
      )
      .all(req.user.id, today, today, today);
  } else {
    // Geçmiş veya gelecek belirli bir gün: sadece o güne planlananlar
    rows = db
      .prepare(
        `SELECT * FROM todos
         WHERE user_id = ? AND due_date = ?
         ORDER BY is_completed ASC, id DESC`
      )
      .all(req.user.id, targetDate);
  }

  const todos = rows.map((t) => {
    const itemDay = String(t.due_date || t.created_at || '').slice(0, 10);
    const isCompleted = Boolean(t.is_completed);
    return {
      ...t,
      is_completed: isCompleted,
      rolled_over: targetDate === today && !isCompleted && Boolean(itemDay) && itemDay < today,
    };
  });
  res.json(todos);
});

app.post('/api/todos', authRequired, (req, res) => {
  const title = String(req.body.title || '').trim();
  const dueDate = req.body.due_date || getTodayLocal();
  if (!title) return res.status(400).json({ error: 'Yapılacak başlığı boş olamaz.' });

  const result = db
    .prepare("INSERT INTO todos (user_id, title, due_date, created_at) VALUES (?, ?, ?, datetime('now', 'localtime'))")
    .run(req.user.id, title, dueDate);

  const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ ...todo, is_completed: Boolean(todo.is_completed), rolled_over: false });
});

app.patch('/api/todos/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Kayıt bulunamadı.' });

  const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
  const isCompleted =
    req.body.is_completed !== undefined ? (req.body.is_completed ? 1 : 0) : existing.is_completed;
  const completedAt = isCompleted ? existing.completed_at || getTodayLocal() : null;

  db.prepare('UPDATE todos SET title = ?, is_completed = ?, completed_at = ? WHERE id = ? AND user_id = ?').run(
    title,
    isCompleted,
    completedAt,
    id,
    req.user.id
  );
  res.json({ ...existing, title, is_completed: Boolean(isCompleted), completed_at: completedAt });
});

app.delete('/api/todos/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM todos WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ ok: true });
});

// ==================== NOTES ====================
app.get('/api/notes', authRequired, (req, res) => {
  const notes = db
    .prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY pinned DESC, updated_at DESC, id DESC')
    .all(req.user.id)
    .map((n) => ({ ...n, pinned: Boolean(n.pinned) }));
  res.json(notes);
});

app.post('/api/notes', authRequired, (req, res) => {
  const title = String(req.body.title || '').trim();
  const content = String(req.body.content || '').trim();
  if (!title) return res.status(400).json({ error: 'Not başlığı zorunludur.' });

  const result = db
    .prepare('INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)')
    .run(req.user.id, title, content);

  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ ...note, pinned: Boolean(note.pinned) });
});

app.put('/api/notes/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Not bulunamadı.' });

  const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
  const content = req.body.content !== undefined ? String(req.body.content).trim() : existing.content;
  const pinned = req.body.pinned !== undefined ? (req.body.pinned ? 1 : 0) : existing.pinned;

  db.prepare(
    "UPDATE notes SET title = ?, content = ?, pinned = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
  ).run(title, content, pinned, id, req.user.id);

  const updated = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
  res.json({ ...updated, pinned: Boolean(updated.pinned) });
});

app.delete('/api/notes/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ ok: true });
});

// ==================== PRODUCTION STATIC FILES ====================
const distDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`PlanHub API sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
});
