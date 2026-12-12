// Controlador: recibe la petición HTTP, llama a los servicios
// y construye la respuesta según el contrato.
const kunnaService = require('../services/kunna.service');
const sampleService = require('../services/sample.service');

function health(req, res) {
    res.status(200).json({
        status: 'ok',
        service: 'acquisition-service'
    });
}

async function createSample(req, res) {
    try {
        // Adquirir la muestra de KUNNA (medidas + features)
        const sampleData = await kunnaService.acquireSample();

        // Almacenar la muestra en MongoDB
        const sample = await sampleService.saveSample(sampleData);

        // Construir la respuesta según el contrato
        res.status(201).json({
            dataId: sample._id,
            features: sample.features,
            featureCount: sample.featureCount,
            createdAt: sample.createdAt
        });
    } catch (error) {
        console.error(error.message);

        // KUNNA no responde a tiempo -> 504
        if (error.name === 'TimeoutError') {
            return res.status(504).json({ message: 'KUNNA no responde (timeout)' });
        }
        // KUNNA responde con error o con datos inválidos -> 502
        if (error.code && error.code.startsWith('KUNNA')) {
            return res.status(502).json({ message: error.message });
        }
        // Cualquier otro error (procesar o guardar en MongoDB) -> 500
        res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = {
    health,
    createSample
};
