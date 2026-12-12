// Servicio KUNNA: pide los datos de consumo a la API externa de KUNNA
// y prepara la muestra (las 3 medidas y el vector de 7 features).
const TIMEOUT_MS = 10000;

function kunnaError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

// ---------------------------------------------------------------
// Rango de fechas (ver targetDate.pdf)
// Si son las 23:00 o más, predecimos mañana; si no, hoy.
// Pedimos los 3 días anteriores: [timeStart, timeEnd)
// ---------------------------------------------------------------
function getTimeRange(ahora = new Date()) {
    const objetivo = new Date(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()));
    if (ahora.getHours() >= 23) {
        objetivo.setUTCDate(objetivo.getUTCDate() + 1);
    }
    const predictionDate = objetivo;                     // día a predecir (00:00)
    const end = new Date(predictionDate);                // final (exclusivo)
    const start = new Date(predictionDate);
    start.setUTCDate(start.getUTCDate() - 3);            // 3 días antes
    return { start, end, predictionDate };
}

// ---------------------------------------------------------------
// TODO 1: Obtener los datos desde KUNNA (petición HTTP con fetch)
// ---------------------------------------------------------------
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
        throw kunnaError('KUNNA_BAD_STATUS', `KUNNA respondió ${response.status}: ${detalle.slice(0, 300)}`);
    }

    const json = await response.json();
    console.log('Respuesta de KUNNA:', JSON.stringify(json).slice(0, 500));
    return json;
}

// ---------------------------------------------------------------
// TODO 2: Procesar los datos recibidos
// De cada registro nos quedamos con la fecha y el consumo, sumamos por día,
// ordenamos del más reciente al más antiguo y comprobamos que hay 3 días.
// ---------------------------------------------------------------
function processMeasurements(data) {
    const records = data?.data?.records;
    if (!Array.isArray(records)) {
        throw kunnaError('KUNNA_INVALID_RESULT', 'La respuesta de KUNNA no tiene data.records');
    }

    const porDia = new Map();
    for (const r of records) {
        const consumo = Number(r.value);
        if (!r.timestamp || !Number.isFinite(consumo)) continue;
        const dia = new Date(r.timestamp).toISOString().slice(0, 10); // "2026-11-25"
        if (!porDia.has(dia)) {
            porDia.set(dia, { timestamp: new Date(r.timestamp), consumption: 0 });
        }
        porDia.get(dia).consumption += consumo;
    }

    const measurements = [...porDia.values()]
        .sort((a, b) => b.timestamp - a.timestamp)   // más reciente primero
        .slice(0, 3);

    if (measurements.length < 3) {
        throw kunnaError('KUNNA_INSUFFICIENT_DATA',
            `KUNNA ha devuelto ${measurements.length} días con datos y se necesitan 3`);
    }
    return measurements;
}

// ---------------------------------------------------------------
// TODO 3: Construir el vector de siete features (orden del contrato)
// Ojo: en JavaScript el domingo es 0 y los meses van de 0 a 11,
// pero en Pandas el lunes es 0 y los meses van de 1 a 12.
// ---------------------------------------------------------------
function buildFeatures(measurements, predictionDate) {
    return [
        measurements[0].consumption,              // consumo_t
        measurements[1].consumption,              // consumo_t-1
        measurements[2].consumption,              // consumo_t-2
        predictionDate.getUTCHours(),             // hora
        (predictionDate.getUTCDay() + 6) % 7,     // dia_semana (lunes = 0)
        predictionDate.getUTCMonth() + 1,         // mes (1-12)
        predictionDate.getUTCDate()               // dia_mes
    ];
}

// ---------------------------------------------------------------
// TODO 4: Devolver la muestra completa para guardarla
// ---------------------------------------------------------------
async function acquireSample() {
    const timeRange = getTimeRange();
    const data = await fetchKunna(timeRange.start, timeRange.end);
    const measurements = processMeasurements(data);
    const features = buildFeatures(measurements, timeRange.predictionDate);
    console.log('Features generadas:', features);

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
