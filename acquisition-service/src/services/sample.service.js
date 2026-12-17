const Sample = require('../models/sample.model');

// Guardar la muestra en MongoDB
async function saveSample(sampleData) {
    const sample = await Sample.create(sampleData);
    return sample;
}

module.exports = { saveSample };
