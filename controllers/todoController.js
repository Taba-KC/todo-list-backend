const todoModel = require('../db/todoModel');

const getAllTodos = (req, res) => {
  res.status(200).json(todoModel.getAll());
};

const getTodoById = (req, res) => {
  const { id } = req.params;
  const todo = todoModel.getById(id);

  if (!todo) {
    return res.status(404).json({ error: `Todo with id ${id} not found` });
  }

  res.status(200).json(todo);
};

const createTodo = (req, res) => {
  const { title, description, completed, dueDate } = req.body;
  const newTodo = todoModel.create({ title, description, completed, dueDate });
  res.status(201).json(newTodo);
};

const updateTodo = (req, res) => {
  const { id } = req.params;
  const { title, description, completed, dueDate } = req.body;

  const updated = todoModel.update(id, { title, description, completed, dueDate });

  if (!updated) {
    return res.status(404).json({ error: `Todo with id ${id} not found` });
  }

  res.status(200).json(updated);
};

const deleteTodo = (req, res) => {
  const { id } = req.params;
  const deleted = todoModel.remove(id);

  if (!deleted) {
    return res.status(404).json({ error: `Todo with id ${id} not found` });
  }

  res.status(200).json({ message: `Todo with id ${id} deleted successfully` });
};

module.exports = { getAllTodos, getTodoById, createTodo, updateTodo, deleteTodo };
