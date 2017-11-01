var express = require('express');
var router = express.Router();
var settingHandlers = require('../controllers/settingController');

router.post('/magento',settingHandlers.magento);
router.get('/list',settingHandlers.list);

module.exports = router;