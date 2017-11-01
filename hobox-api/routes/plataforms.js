var express = require('express');
var router = express.Router();
var settingHandlers = require('../controllers/settingController');

router.post('/magento',settingHandlers.magento);

module.exports = router;