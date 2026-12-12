// Rutas: asocian cada método HTTP + URL con su controlador
const express = require('express');
const controller = require('../controllers/prediction.controller');

const router = express.Router();

router.get('/health', controller.health);          // ¿está vivo el servicio?
router.get('/ready', controller.ready);            // ¿está cargado el modelo?
router.get('/features', controller.getFeatures);   // nombres de las 7 features
router.post('/predictions', controller.predict);   // hacer una predicción

module.exports = router;
