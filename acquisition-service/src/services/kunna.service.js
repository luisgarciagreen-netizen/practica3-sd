const TIMEOUT_MS = 10000;

function kunnaError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

// Dia a predecir: hoy, o manana si son las 23:00 o mas
// Se piden los 3 dias anteriores
function getTimeRange(ahora = new Date()) {
    const objetivo = new Date(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()));
    if (ahora.getHours() >= 23) {
        objetivo.setUTCDate(objetivo.getUTCDate() + 1);
    }
    const predictionDate = objetivo;
    const end = new Date(predictionDate);
    const start = new Date(predictionDate);
    start.setUTCDate(start.getUTCDate() - 3);
    return { start, end, predictionDate };
}

// Pedir los datos a KUNNA
async function fetchKunna(timeStart, timeEnd) {
    const body = {
        time_range: {
            start: timeStart.toISOString(),
            end: timeEnd.toISOString()
        },
        filters: [
            { field: 'magnitude', values: ['electricityfacility'] },
            { field: 'device_id', values: [process.env.KUNNA_ALIAS] }
        ],
        options: {
            limit: 4000
        }
    };

    const response = await fetch(process.env.KUNNA_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-token-open-api': process.env.TOKEN
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS)
    });

    if (!response.ok) {
        const detalle = await response.text();
        throw kunnaError('KUNNA_BAD_STATUS', `KUNNA respondio ${response.status}: ${detalle.slice(0, 300)}`);
    }

    return response.json();
}

// Sumar el consumo por dia y quedarse con los 3 dias mas recientes
function processMeasurements(data) {
    const records = data?.data?.records;
    if (!Array.isArray(records)) {
        throw kunnaError('KUNNA_INVALID_RESULT', 'Respuesta de KUNNA sin data.records');
    }

    const porDia = new Map();
    for (const r of records) {
        const consumo = Number(r.value);
        if (!r.timestamp || !Number.isFinite(consumo)) continue;
        const dia = new Date(r.timestamp).toISOString().slice(0, 10);
        if (!porDia.has(dia)) {
            porDia.set(dia, { timestamp: new Date(r.timestamp), consumption: 0 });
        }
        porDia.get(dia).consumption += consumo;
    }

    const measurements = [...porDia.values()]
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 3);

    if (measurements.length < 3) {
        throw kunnaError('KUNNA_INSUFFICIENT_DATA',
            `KUNNA ha devuelto ${measurements.length} dias y se necesitan 3`);
    }
    return measurements;
}

// Vector de 7 features (lunes = 0, meses 1-12)
function buildFeatures(measurements, predictionDate) {
    return [
        measurements[0].consumption,              // consumo_t
        measurements[1].consumption,              // consumo_t-1
        measurements[2].consumption,              // consumo_t-2
        predictionDate.getUTCHours(),             // hora
        (predictionDate.getUTCDay() + 6) % 7,     // dia_semana
        predictionDate.getUTCMonth() + 1,         // mes
        predictionDate.getUTCDate()               // dia_mes
    ];
}

// Muestra completa para guardar
async function acquireSample() {
    const timeRange = getTimeRange();
    const data = await fetchKunna(timeRange.start, timeRange.end);
    const measurements = processMeasurements(data);
    const features = buildFeatures(measurements, timeRange.predictionDate);
    console.log('Features:', features);

    return {
        source: 'KUNNA',
        deviceId: process.env.KUNNA_ALIAS,
        magnitude: 'electricityfacility',
        metric: 'kWh',
        timeStart: timeRange.start,
        timeEnd: timeRange.end,
        predictionDate: timeRange.predictionDate,
        measurements,
        features,
        featureCount: features.length
    };
}

module.exports = {
    getTimeRange,
    processMeasurements,
    buildFeatures,
    acquireSample
};
