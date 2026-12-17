const orchestratorService = require('../services/orchestrator.service');

function health(req, res) {
    res.status(200).json({ status: 'ok', service: 'orchestrator-service' });
}

async function createExecution(req, res) {
    try {
        const resultado = await orchestratorService.runExecution();
        res.status(200).json(resultado);
    } catch (error) {
        console.error('Error en la ejecucion:', error.message);

        // Un servicio tarda demasiado
        if (error.name === 'TimeoutError') {
            return res.status(504).json({ error: 'Gateway Timeout' });
        }
        // Un servicio falla o no responde
        if (error.code === 'BAD_GATEWAY' || error.cause) {
            return res.status(502).json({ error: 'Bad Gateway: ' + error.message });
        }
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { health, createExecution };
