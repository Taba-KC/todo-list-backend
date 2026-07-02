const express = require('express');
const router = express.Router();
const {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
} = require('../controllers/todoController');
const { validateCreateTodo, validateUpdateTodo } = require('../middleware/validateTodo');

router.get('/', getAllTodos);
router.get('/:id', getTodoById);
router.post('/', validateCreateTodo, createTodo);
router.put('/:id', validateUpdateTodo, updateTodo);
router.delete('/:id', deleteTodo);

module.exports = router;