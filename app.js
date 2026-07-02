const express = require('express');
const cors = require('cors');
const todoRoutes = require('./routes/todoRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/todos', todoRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Backend is running!' });
});

// 404 for unmatched routes, then the central error handler. These must be
// registered after all routes so they only run when nothing else responded.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
