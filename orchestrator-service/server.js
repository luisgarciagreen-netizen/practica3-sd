// Punto de entrada: carga la configuración y arranca el servidor HTTP
require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
    console.log(`orchestrator-service en http://localhost:${PORT}`);
});
