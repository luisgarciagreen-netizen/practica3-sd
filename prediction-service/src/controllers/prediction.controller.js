// Controlador: recibe la petición HTTP, llama a los servicios
// y construye la respuesta HTTP (códigos y JSON del contrato).
const predictionService = require('../services/prediction.service');
const Prediction = require('../models/prediction.model');

function health(req, res) {
    res.status(200).json({ status: 'ok', service: 'prediction-service' });
}

function ready(req, res) {
    const modelVersion = predictionService.MODEL_VERSION;
    if (predictionService.isReady()) {
        return res.status(200).json({ ready: true, modelVersion });
    }
    res.status(503).json({ ready: false, modelVersion, message: 'Model is not ready' });
}

function getFeatures(req, res) {
    res.status(200).json({ features: predictionService.getFeatures() });
}

async function predict(req, res) {
    const inicio = Date.now();
    try {
        const { features, meta = {} } = req.body || {};

        // 1-4. Validar, normalizar, construir el tensor y ejecutar el modelo
        const prediction = await predictionService.predict(features);
        const latencyMs = Date.now() - inicio;

        // 5. Guardar el resultado en MongoDB
        const doc = await Prediction.create({
            features,
            prediction,
            dataId: meta.dataId,
            source: meta.source,
            correlationId: meta.correlationId,
            modelVersion: predictionService.MODEL_VERSION,
            latencyMs
        });

        // 6. Devolver la predicción y sus metadatos (201 Created)
        res.status(201).json({
            predictionId: doc._id,
            prediction,
            timestamp: doc.createdAt,
            latencyMs
        });
    } catch (error) {
        console.error(error.message);
        res.status(error.status || 500).json({
            error: error.status ? error.message : 'Error al ejecutar la predicción o guardarla'
        });
    }
}

module.exports = { health, ready, getFeatures, predict };
