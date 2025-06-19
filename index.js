// File: index.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const loginRoutes = require('./routes/loginRoutes');

const app = express();
const { MONGO_URI } = process.env;

app.use(express.json());

// DB Connection
mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error('MongoDB Connection Failed:', err));

// Routes
app.use('/api', loginRoutes);

// Server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
