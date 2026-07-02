const yup = require('yup');

const createTodoSchema = yup.object({
  title: yup.string().trim().required('Title is required and cannot be empty'),
  description: yup.string().optional(),
  completed: yup.boolean().optional(),
  dueDate: yup.string().optional(),
});

const updateTodoSchema = yup.object({
  title: yup.string().trim().min(1, 'Title cannot be empty'),
  description: yup.string().optional(),
  completed: yup.boolean().optional(),
  dueDate: yup.string().optional(),
});

const validate = (schema) => async (req, res, next) => {
  try {
    await schema.validate(req.body, { abortEarly: false });
    next();
  } catch (err) {
    return res.status(400).json({ errors: err.errors });
  }
};

module.exports = {
  validateCreateTodo: validate(createTodoSchema),
  validateUpdateTodo: validate(updateTodoSchema),
};