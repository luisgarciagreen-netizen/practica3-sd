const express = require('express');
const controller = require('../controllers/orchestrator.controller');

const router = express.Router();

// Comprobar el estado del microservicio
router.get('/health', controller.health);

// Ejecutar el flujo completo: adquirir datos y predecir
router.post('/executions', controller.createExecution);

module.exports = router;
