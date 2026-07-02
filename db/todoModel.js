const crypto = require('crypto');
const db = require('./db');

// Convert a raw database row (completed stored as 0/1) into the shape the API
// returns, where completed is a real boolean.
const mapRow = (row) =>
  row ? { ...row, completed: Boolean(row.completed) } : row;

const getAll = () => {
  const rows = db.prepare('SELECT * FROM todos ORDER BY createdAt ASC').all();
  return rows.map(mapRow);
};

const getById = (id) => {
  const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
  return mapRow(row);
};

const create = ({ title, description, completed, dueDate }) => {
  const newTodo = {
    id: crypto.randomUUID(),
    title,
    description: description || '',
    completed: completed ?? false,
    dueDate: dueDate ?? null,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO todos (id, title, description, completed, dueDate, createdAt)
     VALUES (@id, @title, @description, @completed, @dueDate, @createdAt)`
  ).run({ ...newTodo, completed: newTodo.completed ? 1 : 0 });

  return newTodo;
};

const update = (id, fields) => {
  const existing = getById(id);
  if (!existing) return null;

  const updated = {
    ...existing,
    ...(fields.title !== undefined && { title: fields.title }),
    ...(fields.description !== undefined && { description: fields.description }),
    ...(fields.completed !== undefined && { completed: fields.completed }),
    ...(fields.dueDate !== undefined && { dueDate: fields.dueDate }),
  };

  db.prepare(
    `UPDATE todos
     SET title = @title, description = @description,
         completed = @completed, dueDate = @dueDate
     WHERE id = @id`
  ).run({
    id,
    title: updated.title,
    description: updated.description,
    completed: updated.completed ? 1 : 0,
    dueDate: updated.dueDate ?? null,
  });

  return updated;
};

const remove = (id) => {
  const result = db.prepare('DELETE FROM todos WHERE id = ?').run(id);
  return result.changes > 0;
};

module.exports = { getAll, getById, create, update, remove };
