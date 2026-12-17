const express = require('express');
const { memory, parseMultipartJson } = require('../middleware/upload');
const { aiLimiter } = require('../middleware/security');
const activity = require('../controllers/activityController');
const rewards = require('../controllers/rewardController');
const notifications = require('../controllers/notificationController');
const chats = require('../controllers/chatController');
const reminders = require('../controllers/reminderController');
const ocr = require('../controllers/ocrController');
const insights = require('../controllers/insightsController');

const activityRouter = express.Router();
activityRouter.get('/', activity.activity);

const rewardRouter = express.Router();
rewardRouter.get('/', rewards.getRewards);

const notificationRouter = express.Router();
notificationRouter.get('/', notifications.list);
notificationRouter.post('/read-all', notifications.markAllRead);
notificationRouter.post('/:id/read', notifications.markRead);

const chatRouter = express.Router();
chatRouter.get('/', chats.listChats);
chatRouter.post('/direct', chats.openDirect);
chatRouter.get('/:id/messages', chats.listMessages);
chatRouter.post('/:id/messages', chats.sendMessage);
chatRouter.put('/:id/pin', chats.pinChat);

const reminderRouter = express.Router();
reminderRouter.get('/', reminders.getReminders);
reminderRouter.post('/', reminders.saveSchedule);
reminderRouter.post('/send', reminders.sendNow);
reminderRouter.delete('/:id', reminders.deleteSchedule);

// "Uploads" – receipt scanning (expense attachments & avatars are uploaded on their own routes)
const uploadRouter = express.Router();
uploadRouter.get('/ocr/status', ocr.status);
uploadRouter.post('/ocr/scan', memory.single('receipt'), ocr.scan);
uploadRouter.post('/ai/bill', aiLimiter, memory.single('receipt'), parseMultipartJson, ocr.aiBill);

const insightsRouter = express.Router();
insightsRouter.get('/spending', insights.spending);
insightsRouter.get('/scoreboard', insights.scoreboard);
insightsRouter.post('/trip-pack', insights.tripPack);

module.exports = { activityRouter, rewardRouter, notificationRouter, chatRouter, reminderRouter, uploadRouter, insightsRouter };
