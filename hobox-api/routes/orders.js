var express = require('express');
var router = express.Router();
var orderHandlers = require('../controllers/ordersController');

router.get('/sync/orders',orderHandlers.getOrders); // chamnge it for put sync
router.get('/list/orders/:page',orderHandlers.listOrders);
router.get('/shipping',orderHandlers.getShippingML);
router.get('/sync',orderHandlers.sendOrderToMagento);
router.get('/summary', orderHandlers.getOrdersSummaryReports);
router.get('/reports/dates', orderHandlers.getOrdersReportsByDate);
router.get('/reportproducts/:orderBy', orderHandlers.getOrdersProductsReports);
router.get('/:id',orderHandlers.getOrder);

module.exports = router;
