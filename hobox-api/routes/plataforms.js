var express = require('express');
var router = express.Router();
var settingHandlers = require('../controllers/settingController');
let attributesHandlers = require('../controllers/attributesController');
let categoriesHandlers = require('../controllers/categoriesController');



/**
 * @swagger
 *  definitions:
 *
 *   Plataform:
 *     properties:
 *       id:
 *         type: string
 *       name:
 *         type: string
 *       plataform:
 *         type: string
 *       url:
 *         type: string
 *
 *   MagentoSettings:
 *      properties:
 *          url:
 *              type: string
 *          pathApi:
 *              type: string
 *          user:
 *              type: string
 *          password:
 *              type: string
 *          store:
 *              type: string
 *
 *
 *
 *
 *
 *
 *
 *
 *
 */

 /**
 *@swagger
 * /plataforms:
 *   get:
 *     tags:
 *       - Plataforms
 *     description: Returns all plataforms
 *     produces:
 *       - application/json
 *     responses:
 *       200:
 *         description: An array of plataforms
 *         schema:
 *              type: array
 *              items:
 *                  $ref: '#/definitions/Plataform'
 *
 */
router.get('/',settingHandlers.list);

/**
 *@swagger
 * /plataforms/{id}:
 *   get:
 *     tags:
 *       - Plataforms
 *     description: Returns a single plataform
 *     produces:
 *       - application/json
 *     parameters:
 *       - name: id
 *         description: plataforms id
 *         in: path
 *         required: true
 *         schema:
 *           $ref: "#/definitions/Plataform"
 *     responses:
 *       200:
 *         description: a single plataform
 *         schema:
 *              $ref: '#/definitions/Plataform'
 *
 */

//get plataform
router.get('/:id',settingHandlers.getPLataformById);

/**
 *@swagger
 * /plataforms/magento:
 *   post:
 *     tags:
 *       - Plataforms
 *     description: Allow users add magento plataform
 *     produces:
 *       - application/json
 *     parameters:
 *            -
 *             in: body
 *             name: body
 *             description: Magento Settings
 *             required: true
 *             schema:
 *              $ref: '#/definitions/MagentoSettings'
 *     responses:
 *       200:
 *         description: Successfully created
 *         schema:
 *              $ref: '#/definitions/Plataform'
 */

//create magento plataform
router.post('/magento',settingHandlers.setMagento);

/**
 *@swagger
 * /plataforms/mercadolivre:
 *   post:
 *     tags:
 *       - Plataforms
 *     description: Allow users add mercadolivre plataform
 *     produces:
 *       - application/json
 *     parameters:
 *            -
 *             in: body
 *             name: body
 *             description: Mercado Livre Settings
 *             required: true
 *             schema:
 *              $ref: '#/definitions/MagentoSettings'
 *     responses:
 *       200:
 *         description: Successfully created
 *         schema:
 *              $ref: '#/definitions/Plataform'
 */

//create and update mercado livre plataform
router.post('/mercadolivre',settingHandlers.setMercadoLivre);



//delete plataform
router.delete('/:id',settingHandlers.delPlataform);

//get orders status mapped for mercado livre
router.get('/:id/orderStatus',settingHandlers.getOrderStatus);

//update orders status mapped for mercado livre
router.put('/:id/orderStatus',settingHandlers.updateOrderStatus);

//update mappedAttributes for mercado livre
router.put('/:id/mapped-attributes',settingHandlers.updateMappedAttributes);

router.get('/:id/mapped-attributes',settingHandlers.getAttributesMapped);


//auth mercado livre
router.get('/mercadolivre/auth',settingHandlers.authMercadoLivre);


//list attributes from Mercado livre
router.get('/:id/attributes/mercadolivre',attributesHandlers.getAttributesML);

router.get('/:id/categories/mercadolivre/:categoryId',categoriesHandlers.getCategoriesML);

//update mapped categories for mercado livre
router.put('/:id/mapped-categories',settingHandlers.updateMappedCategories);

//get mapped categories for mercado livre
router.get('/:id/mapped-categories',settingHandlers.getCategoriesMapped);



//should be removed
/* router.get('/mercadolivre/:id',settingHandlers.getMercadoLivre);
router.get('/magento/:id',settingHandlers.getMagento); */


module.exports = router;