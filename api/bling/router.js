var express = require('express');
var router = express.Router();
const orderSync = require('./order/controller/sync');


//sync orders hobox with Bling
router.get('/order',orderSync);


module.exports = router;
