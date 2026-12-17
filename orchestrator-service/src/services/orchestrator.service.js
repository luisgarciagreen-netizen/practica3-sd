const crypto = require('crypto');

const TIMEOUT_MS = 15000;

// POST con JSON a otro servicio
async function postJson(url, body) {
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS)
    });

    if (!response.ok) {
        const detalle = await response.text();
        const error = new Error(`${url} respondio ${response.status}: ${detalle.slice(0, 200)}`);
        error.code = 'BAD_GATEWAY';
        throw error;
    }
    return response.json();
}

async function runExecution() {
    // Id para seguir la peticion en los logs
    const correlationId = crypto.randomUUID();
    console.log(`[${correlationId}] Nueva ejecucion`);

    // 1. Pedir la muestra a acquisition
    const sample = await postJson(process.env.ACQUISITION_URL, {});
    console.log(`[${correlationId}] Features:`, sample.features);

    // 2. Pedir la prediccion a prediction
    const result = await postJson(process.env.PREDICTION_URL, {
        features: sample.features,
        meta: {
            dataId: sample.dataId,
            source: 'orchestrator',
            correlationId
        }
    });
    console.log(`[${correlationId}] Prediccion:`, result.prediction);

    // 3. Respuesta para el frontend
    return {
        dataId: sample.dataId,
        predictionId: result.predictionId,
        prediction: result.prediction,
        timestamp: result.timestamp
    };
}

module.exports = { runExecution };
