const express = require('express');
const { getAvailability, getRoom } = require('../controllers/roomController');

const router = express.Router();

router.get('/:id/availability', getAvailability);
router.get('/:id', getRoom);

module.exports = router;
