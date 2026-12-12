// Controlador: recibe la petición del frontend, llama al servicio
// de orquestación y traduce los errores a códigos HTTP.
const orchestratorService = require('../services/orchestrator.service');

function health(req, res) {
    res.status(200).json({ status: 'ok', service: 'orchestrator-service' });
}

async function createExecution(req, res) {
    try {
        const resultado = await orchestratorService.runExecution();
        res.status(200).json(resultado);
    } catch (error) {
        console.error('Error en la ejecución:', error.message);

        // Un servicio ha tardado demasiado -> 504
        if (error.name === 'TimeoutError') {
            return res.status(504).json({ error: 'Gateway Timeout: un servicio ha tardado demasiado' });
        }
        // Un servicio ha respondido con error o no se ha podido conectar -> 502
        if (error.code === 'BAD_GATEWAY' || error.cause) {
            return res.status(502).json({ error: 'Bad Gateway: ' + error.message });
        }
        // Error inesperado en el propio orquestador -> 500
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = { health, createExecution };
