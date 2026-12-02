const express = require('express');
const optionalAuth = require('../middleware/optionalAuth');
const {
  onboardChat,
  getChatHistory,
  sendChatMessage,
  resetChat,
} = require('../controllers/chatController');

const router = express.Router();

router.use(optionalAuth);

router.post('/onboard', onboardChat);
router.get('/history', getChatHistory);
router.post('/message', sendChatMessage);
router.delete('/reset', resetChat);

module.exports = router;
