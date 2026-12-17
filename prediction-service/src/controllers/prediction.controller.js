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

        // Validar, normalizar y ejecutar el modelo
        const prediction = await predictionService.predict(features);
        const latencyMs = Date.now() - inicio;

        // Guardar en MongoDB
        const doc = await Prediction.create({
            features,
            prediction,
            dataId: meta.dataId,
            source: meta.source,
            correlationId: meta.correlationId,
            modelVersion: predictionService.MODEL_VERSION,
            latencyMs
        });

        // Respuesta
        res.status(201).json({
            predictionId: doc._id,
            prediction,
            timestamp: doc.createdAt,
            latencyMs
        });
    } catch (error) {
        console.error(error.message);
        res.status(error.status || 500).json({
            error: error.status ? error.message : 'Error al predecir o guardar'
        });
    }
}

module.exports = { health, ready, getFeatures, predict };
