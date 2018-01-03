var express = require('express');
var router = express.Router();
var productHandlers = require('../controllers/productsController.js');


//get all products
router.get('/',productHandlers.getProducts);

//get a specific product
router.get('/:id',productHandlers.getDetails);

//get categories
router.get('/categories',productHandlers.getCategories);

//sync products
router.get('/sync',productHandlers.sync);

//sync products integrator
router.get('/syncIntegrator',productHandlers.syncIntegrator);

//sync categories of the products
router.get('/sync/categories',productHandlers.categories);
router.get('/sync/info',productHandlers.info);
router.get('/custom',productHandlers.customapi);
router.get('/test',productHandlers.getMagentoProducts);      

module.exports = router;