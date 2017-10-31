var express = require('express');
var router = express.Router();
var settingHandlers = require('../controllers/settingController');

router.get('/magento',setting.magento);

module.exports = router;