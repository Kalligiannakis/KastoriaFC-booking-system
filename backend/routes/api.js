const express = require('express');
const clubCtrl = require('../controllers/clubcontroller');
const ticketCtrl = require('../controllers/ticketcontroller');

const router = express.Router();

router.get('/club', clubCtrl.getClubInfo);
router.get('/roster', clubCtrl.getRoster);

router.get('/tickets/summary', ticketCtrl.getTicketsSummary);
router.post('/tickets/season', ticketCtrl.bookSeasonTicket);
router.post('/tickets/match', ticketCtrl.bookMatchTicket);

router.get('/traffic/stats', ticketCtrl.getTrafficStats);

module.exports = router;
