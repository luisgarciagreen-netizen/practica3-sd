// Servicio: la lógica de inteligencia artificial.
// No sabe nada de HTTP (no usa req ni res).
const ort = require('onnxruntime-node');
const path = require('path');
const fs = require('fs');

const MODEL_VERSION = 'v1.0';

// Rutas de los archivos exportados desde Kaggle
const modelPath = path.join(__dirname, '../../modelo/modelo.onnx');
const normPath = path.join(__dirname, '../../modelo/normalizacion.json');

// Parámetros de normalización del entrenamiento (medias y desviaciones)
const norm = JSON.parse(fs.readFileSync(normPath, 'utf8'));

let session = null; // sesión de ONNX Runtime (el modelo cargado en memoria)

// Cargar el modelo UNA sola vez, al arrancar
async function initModel() {
    session = await ort.InferenceSession.create(modelPath);
    console.log('Modelo ONNX cargado correctamente');
}

function isReady() {
    return session !== null;
}

function getFeatures() {
    return norm.features;
}

async function predict(features) {
    // Si el modelo no está cargado -> 503
    if (!isReady()) {
        const error = new Error('Model is not ready');
        error.status = 503;
        throw error;
    }

    // 1. Validar: array de 7 números finitos -> si no, 400
    if (!Array.isArray(features) ||
        features.length !== norm.mean.length ||
        !features.every(v => typeof v === 'number' && Number.isFinite(v))) {
        const error = new Error(`Se esperan ${norm.mean.length} valores numéricos`);
        error.status = 400;
        throw error;
    }

    // 2. Normalizar con los parámetros del entrenamiento: (x - media) / desviación
    const datos = features.map((valor, i) => (valor - norm.mean[i]) / norm.scale[i]);

    // 3. Construir el tensor de entrada: 1 fila x 7 columnas
    const tensor = new ort.Tensor('float32', Float32Array.from(datos), [1, datos.length]);

    // 4. Ejecutar la inferencia
    const resultado = await session.run({ [session.inputNames[0]]: tensor });

    // Devolver el consumo predicho
    return resultado[session.outputNames[0]].data[0];
}

module.exports = { MODEL_VERSION, initModel, isReady, getFeatures, predict };
