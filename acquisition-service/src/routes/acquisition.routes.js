const express = require('express');
const controller = require('../controllers/acquisition.controller');

const router = express.Router();

router.get('/health', controller.health);
router.post('/samples', controller.createSample);

module.exports = router;
