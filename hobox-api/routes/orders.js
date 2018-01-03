var express = require('express');
var router = express.Router();
var orderHandlers = require('../controllers/ordersController');

router.get('/sync',orderHandlers.getOrders); // chamnge it for put sync

//get orders  - replace params page for query param
router.get('/',orderHandlers.listOrders);

//get a specific order 
router.get('/:id',orderHandlers.getOrder);

router.get('/shipping',orderHandlers.getShippingML);

//method sync orders
router.get('/sync',orderHandlers.sendOrderToMagento);

//get summary of orders
router.get('/summary', orderHandlers.getOrdersSummaryReports);

//get reports of orders
router.get('/reports/dates', orderHandlers.getOrdersReportsByDate);

//get reports produts of orders
router.get('/reportproducts/:orderBy', orderHandlers.getOrdersProductsReports);

module.exports = router;
