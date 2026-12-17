const express = require('express');
const acquisitionRoutes = require('./routes/acquisition.routes');

const app = express();

// Leer JSON del body
app.use(express.json());

// Rutas
app.use('/', acquisitionRoutes);

module.exports = app;
