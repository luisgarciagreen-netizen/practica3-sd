const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
    features: { type: [Number], required: true },
    prediction: { type: Number, required: true },
    dataId: String,
    source: String,
    correlationId: String,
    modelVersion: String,
    latencyMs: Number
}, {
    timestamps: true,
    collection: 'predictions'
});

module.exports = mongoose.model('Prediction', predictionSchema);
