var express = require('express');
var router = express.Router();
const orderHandlers = require('./order/listOrders');
const feedHandlers = require('./feed/submitFeed');
const getFeedHandlers = require('./feed/getFeedSubmissionList');
const getReports = require('./reports/requestReport');
const getProduct = require('./product/listMatchingProducts');




router.post('/',orderHandlers);
router.post('/feed',feedHandlers);
router.get('/feed',getFeedHandlers);
router.get('/reports',getReports);
router.get('/product',getProduct);






module.exports = router;