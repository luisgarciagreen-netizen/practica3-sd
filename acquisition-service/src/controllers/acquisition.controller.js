const kunnaService = require('../services/kunna.service');
const sampleService = require('../services/sample.service');

function health(req, res) {
    res.status(200).json({ status: 'ok', service: 'acquisition-service' });
}

async function createSample(req, res) {
    try {
        // Obtener la muestra de KUNNA
        const sampleData = await kunnaService.acquireSample();

        // Guardar en MongoDB
        const sample = await sampleService.saveSample(sampleData);

        // Respuesta
        res.status(201).json({
            dataId: sample._id,
            features: sample.features,
            featureCount: sample.featureCount,
            createdAt: sample.createdAt
        });
    } catch (error) {
        console.error(error.message);

        // KUNNA no responde
        if (error.name === 'TimeoutError') {
            return res.status(504).json({ message: 'KUNNA no responde' });
        }
        // Error de KUNNA o datos invalidos
        if (error.code && error.code.startsWith('KUNNA')) {
            return res.status(502).json({ message: error.message });
        }
        res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = { health, createSample };
