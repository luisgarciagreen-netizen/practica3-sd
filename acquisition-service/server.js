require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./src/app');

const PORT = process.env.PORT || 3001;

async function iniciar() {
    // Conectar a MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Conectado a MongoDB');

    // Arrancar el servidor
    app.listen(PORT, () => {
        console.log(`acquisition-service en http://localhost:${PORT}`);
    });
}

iniciar().catch(error => {
    console.error('Error al iniciar el servidor:', error);
    process.exit(1);
});
