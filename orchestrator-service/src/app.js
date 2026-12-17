const express = require('express');
const cors = require('cors');
const orchestratorRoutes = require('./routes/orchestrator.routes');

const app = express();

// Permitir peticiones desde el frontend
app.use(cors());

// Leer JSON del body
app.use(express.json());

// Rutas
app.use('/', orchestratorRoutes);

module.exports = app;
