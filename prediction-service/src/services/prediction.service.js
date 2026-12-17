const ort = require('onnxruntime-node');
const path = require('path');
const fs = require('fs');

const MODEL_VERSION = 'v1.0';

// Archivos del modelo
const modelPath = path.join(__dirname, '../../modelo/modelo.onnx');
const normPath = path.join(__dirname, '../../modelo/normalizacion.json');

// Medias y desviaciones del entrenamiento
const norm = JSON.parse(fs.readFileSync(normPath, 'utf8'));

let session = null;

// Cargar el modelo una sola vez
async function initModel() {
    session = await ort.InferenceSession.create(modelPath);
    console.log('Modelo ONNX cargado');
}

function isReady() {
    return session !== null;
}

function getFeatures() {
    return norm.features;
}

async function predict(features) {
    // Modelo no cargado
    if (!isReady()) {
        const error = new Error('Model is not ready');
        error.status = 503;
        throw error;
    }

    // Validar: 7 numeros
    if (!Array.isArray(features) ||
        features.length !== norm.mean.length ||
        !features.every(v => typeof v === 'number' && Number.isFinite(v))) {
        const error = new Error(`Se esperan ${norm.mean.length} valores numericos`);
        error.status = 400;
        throw error;
    }

    // Normalizar
    const datos = features.map((valor, i) => (valor - norm.mean[i]) / norm.scale[i]);

    // Tensor 1x7
    const tensor = new ort.Tensor('float32', Float32Array.from(datos), [1, datos.length]);

    // Ejecutar el modelo
    const resultado = await session.run({ [session.inputNames[0]]: tensor });

    return resultado[session.outputNames[0]].data[0];
}

module.exports = { MODEL_VERSION, initModel, isReady, getFeatures, predict };
