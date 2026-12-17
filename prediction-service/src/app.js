const express = require('express');
const predictionRoutes = require('./routes/prediction.routes');

const app = express();

// Leer JSON del body
app.use(express.json());

// Rutas
app.use('/', predictionRoutes);

module.exports = app;
