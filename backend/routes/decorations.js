const express = require('express');
const router  = express.Router({ mergeParams: true });
const ctrl    = require('../controllers/decorationController');

// GET  /api/palaces/:palaceId/decorations
router.get('/',    ctrl.getDecorations);
// POST /api/palaces/:palaceId/decorations
router.post('/',   ctrl.createDecoration);

module.exports = router;
