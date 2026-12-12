// Punto de entrada: carga la configuración, conecta a MongoDB,
// carga el modelo y, cuando todo está listo, arranca el servidor HTTP.
require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./src/app');
const predictionService = require('./src/services/prediction.service');

const PORT = process.env.PORT || 3002;

async function iniciar() {
    // 1. Conectar con MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Conectado a MongoDB');

    // 2. Cargar el modelo ONNX antes de aceptar peticiones
    await predictionService.initModel();

    // 3. Arrancar el servidor HTTP
    app.listen(PORT, () => {
        console.log(`prediction-service en http://localhost:${PORT}`);
    });
}

iniciar().catch(error => {
    console.error('Error al iniciar el servidor:', error);
    process.exit(1);
});
