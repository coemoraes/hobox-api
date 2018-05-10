const express = require('express');
const router = express.Router();
const productHandlers = require('./controller/product.js');
const productMercadolivreHandlers = require('./controller/product.mercadolivre.js');


/**
 *@swagger
 * definitions:
 *
 *  Attribute:
 *   type: object
 *   properties:
 *      key:
 *          type: string
 *      name:
 *          type: string
 *
 *
 *  Product:
 *   type: object
 *   properties:
 *      id:
 *          type: string
 *      sku:
 *          type: string
 *      status:
 *          type: string
 *      name:
 *          type: string
 *      description:
 *          type: string
 *      images:
 *          type: string
 *      categories:
 *        schema:
 *          type: array
 *          items:
 *            $ref: '#/definitions/Category'
 *      attributes:
 *          type: array
 *          items:
 *            type: object
 *            properties:
 *             key:
 *               type: string
 *             value:
 *               type: string
 *      options_attributes:
 *          type: array
 *          items:
 *             $ref: '#/definitions/Attribute'
 *      price:
 *        type: number
 *      qty:
 *        type: number
 *      weight:
 *        type: number
 *
**/

/**
 *@swagger
 * /products:
 *   get:
 *     parameters:
 *      - in: query
 *        name: page
 *        schema:
 *          type: integer
 *        description: The page of collection
 *      - in: query
 *        name: limit
 *        schema:
 *          type: integer
 *        description: The numbers of items to return
 *      - in: query
 *        name: sku
 *        schema:
 *          type: string
 *        description: product sku
 *      - in: query
 *        name: name
 *        schema:
 *          type: string
 *        description: product name
 *     tags:
 *       - Products
 *     description: Returns all products
 *     produces:
 *       - application/json
 *     responses:
 *       200:
 *         description: An array of products
 *         schema:
 *              type: array
 *              items:
 *                  type: object
 *                  properties:
 *                    _id:
 *                      type: string
 *                    sku:
 *                      type: string
 *                    status:
 *                      type: string
 *                    name:
 *                      type: string
 *                    description:
 *                      type: string
 *                    images:
 *                      type: string
 *                    categories:
 *                        type: array
 *                        items:
 *                          $ref: '#/definitions/Category'
 *                    price:
 *                      type: number
 *                    qty:
 *                      type: number
 *
 */

//get all products
router.get('/',productHandlers.getList);

/*Mercado livre */
//get products from Mercado livre
router.get('/mercadolivre',productMercadolivreHandlers.getProductsML);
//sync products from Mercado livre
router.post('/mercadolivre/sync',productMercadolivreHandlers.syncProductFromML);
//sync products with marketplaces
router.post('/marketplace/send',productMercadolivreHandlers.sendProductsToMarketplace);


/**
 *@swagger
 * /products/{sku}:
 *   get:
 *     tags:
 *       - Products
 *     description: Returns a product by sku
 *     parameters:
 *       - name: sku
 *         description: product sku
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     produces:
 *       - application/json
 *     responses:
 *       200:
 *         description: A product
 *         schema:
 *              type: array
 *              items:
 *                 $ref: '#/definitions/Product'
 *
 *
 */
//get a specific product
router.get('/:sku',productHandlers.getProduct);

/**
 *@swagger
 * /products/magento/sync:
 *   post:
 *     tags:
 *       - Products
 *     description: Synchronize products with magento plataform
 *     produces:
 *       - application/json
 *     responses:
 *       200:
 *         description: sync started
 *
 */

//sync products integrator
router.post('/magento/sync',productHandlers.syncProductIntegrator);


/**@swagger
* /products/magento/sync/stock:
*   post:
*     tags:
*       - Products
*     description: Synchronize stock of product from magento plataform
*     produces:
*       - application/json
*     responses:
*       200:
*         description: sync started
*
*/

//sync stock of products
router.post('/magento/sync/stock',productHandlers.syncStock);




//sync products
//router.get('/sync',productHandlers.sync);



//sync categories of the products
//router.get('/sync/categories',productHandlers.categories);
//router.get('/sync/info',productHandlers.info);
//router.get('/custom',productHandlers.customapi);
//router.get('/test',productHandlers.getMagentoProducts);

module.exports = router;