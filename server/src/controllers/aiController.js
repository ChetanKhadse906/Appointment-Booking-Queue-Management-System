const { askHealthcareAssistant } = require('../services/aiService');

const chatWithAssistant = async (req, res, next) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'A text prompt is required to communicate with CareFlow Assistant',
      });
    }

    if (prompt.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Prompt exceeds maximum character length of 1000',
      });
    }

    const response = await askHealthcareAssistant(prompt.trim());
    return res.status(200).json(response);
  } catch (err) {
    next(err);
  }
};

module.exports = { chatWithAssistant };
