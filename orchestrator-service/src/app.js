// Configuración de Express: middleware y rutas
const express = require('express');
const cors = require('cors');
const orchestratorRoutes = require('./routes/orchestrator.routes');

const app = express();

// CORS: permite que la interfaz web (otro origen: puerto 80) llame a este servicio
app.use(cors());

// Middleware para interpretar peticiones JSON
app.use(express.json());

// Registrar rutas
app.use('/', orchestratorRoutes);

module.exports = app;
