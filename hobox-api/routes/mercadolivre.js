var express = require('express');
var router = express.Router();
var mercadolivreHandlers = require('../controllers/mercadolivreController');

router.get('/sync/orders',mercadolivreHandlers.getOrders);
router.get('/list/orders/:page',mercadolivreHandlers.listOrders);
router.get('/order/shipping',mercadolivreHandlers.getShippingML);
router.get('/order/sync',mercadolivreHandlers.sendOrderToMagento);
router.get('/order/:id',mercadolivreHandlers.getOrder);

module.exports = router;
