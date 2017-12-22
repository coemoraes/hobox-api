var express = require('express');
var router = express.Router();
var orderHandlers = require('../controllers/mercadolivreController');

router.get('/sync/orders',orderHandlers.getOrders);
router.get('/list/orders/:page',orderHandlers.listOrders);
router.get('/order/shipping',orderHandlers.getShippingML);
router.get('/order/sync',orderHandlers.sendOrderToMagento);
router.get('/orders/summary', orderHandlers.getOrdersSummaryReports);
router.get('/orders/reports/dates', orderHandlers.getOrdersReportsByDate);
router.get('/orders/reportproducts/:orderBy', orderHandlers.getOrdersProductsReports);
router.get('/order/:id',orderHandlers.getOrder);


module.exports = router;
