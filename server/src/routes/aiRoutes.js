const express = require('express');
const { chatWithAssistant } = require('../controllers/aiController');
const { apiLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/chat', apiLimiter, chatWithAssistant);

module.exports = router;
