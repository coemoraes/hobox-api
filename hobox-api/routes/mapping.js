var express = require('express');
var router = express.Router();
var mappingHandlers = require('../controllers/mappingController');

router.get('/list/orderstatus',mappingHandlers.getOrderStatusMagento);
router.get('/product',mappingHandlers.getProductFromML);


module.exports = router;