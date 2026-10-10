const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/decorationController');

// PUT    /api/decorations/:decorId
router.put('/:decorId',    ctrl.updateDecoration);
// DELETE /api/decorations/:decorId
router.delete('/:decorId', ctrl.deleteDecoration);

module.exports = router;
