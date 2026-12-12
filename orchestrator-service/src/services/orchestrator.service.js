// Servicio de orquestación: coordina a los otros dos microservicios.
// No calcula nada: pide los datos a acquisition y se los pasa a prediction.
const crypto = require('crypto');

const TIMEOUT_MS = 15000;

// Envía un POST con JSON a otro microservicio y devuelve su respuesta
async function postJson(url, body) {
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS)
    });

    if (!response.ok) {
        const detalle = await response.text();
        const error = new Error(`${url} respondió ${response.status}: ${detalle.slice(0, 200)}`);
        error.code = 'BAD_GATEWAY';
        throw error;
    }
    return response.json();
}

async function runExecution() {
    // Identificador para seguir esta ejecución en los logs de los tres servicios
    const correlationId = crypto.randomUUID();
    console.log(`[${correlationId}] Nueva ejecución`);

    // 1. Pedir una muestra nueva a acquisition-service
    const sample = await postJson(process.env.ACQUISITION_URL, {});
    console.log(`[${correlationId}] Features:`, sample.features);

    // 2. Pedir la predicción a prediction-service
    const result = await postJson(process.env.PREDICTION_URL, {
        features: sample.features,
        meta: {
            dataId: sample.dataId,
            source: 'orchestrator',
            correlationId
        }
    });
    console.log(`[${correlationId}] Predicción:`, result.prediction);

    // 3. Respuesta compacta para el frontend
    return {
        dataId: sample.dataId,
        predictionId: result.predictionId,
        prediction: result.prediction,
        timestamp: result.timestamp
    };
}

module.exports = { runExecution };
