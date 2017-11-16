var express = require('express');
var router = express.Router();
var productHandlers = require('../controllers/productsController.js');

router.get('/sync',productHandlers.sync);
router.get('/all',productHandlers.getProducts);
router.get('/:id',productHandlers.getDetails);   

router.get('/syncIntegrator',productHandlers.syncIntegrator);  
router.get('/sync/categories',productHandlers.categories);
router.get('/categories',productHandlers.getCategories);
router.get('/sync/info',productHandlers.info);
router.get('/custom',productHandlers.customapi);
router.get('/test',productHandlers.getMagentoProducts);      

module.exports = router;