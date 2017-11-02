var express = require('express');
var router = express.Router();
var settingHandlers = require('../controllers/settingController');

router.post('/magento',settingHandlers.setMagento);

router.get('/magento/:id',settingHandlers.getMagento);
router.delete('/:id',settingHandlers.delPlataform);
router.get('/list',settingHandlers.list);

module.exports = router;