var express = require('express');
var router = express.Router();
const orderHandlers = require('./order/listOrders');
const feedHandlers = require('./feed/submitFeed');
const getFeedList = require('./feed/getFeedSubmissionList');
const getFeedResult = require('./feed/getFeedSubmissionResult');
const getReports = require('./reports/requestReport');
const getReportsId = require('./reports/getReport');
const getReportList = require('./reports/getReportList');


const getProduct = require('./product/getMatchingProduct');
const getCategories = require('./category/getCategories');





router.post('/',orderHandlers);
router.post('/feed',feedHandlers);
router.get('/feed/:id',getFeedResult);
router.get('/feed',getFeedList);
router.get('/reports',getReports);
router.get('/reports/list',getReportList);
router.get('/reports/:id',getReportsId);
router.get('/product',getProduct);
router.get('/categories',getCategories);






module.exports = router;