// Modelo de datos: cómo se guarda cada predicción en MongoDB
const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
    features: { type: [Number], required: true },   // las 7 features sin normalizar
    prediction: { type: Number, required: true },   // consumo predicho
    dataId: String,          // referencia a la muestra de acquisition-service
    source: String,          // quién pidió la predicción (orchestrator)
    correlationId: String,   // id para seguir la petición entre servicios
    modelVersion: String,
    latencyMs: Number
}, {
    timestamps: true,        // añade createdAt y updatedAt
    collection: 'predictions'
});

module.exports = mongoose.model('Prediction', predictionSchema);
