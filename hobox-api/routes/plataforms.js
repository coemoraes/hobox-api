var express = require('express');
var router = express.Router();
var settingHandlers = require('../controllers/settingController');

 /**
 *@swagger
 *definitions:
 *   Plataform:
 *     type: "object"
 *     properties:
 *       name:
 *         type: "string"
 *       breed:
 *         type: "string"
 *       age:
 *         type: "integer"
 *       sex:
 *         type: "string"
 *     json:
 *       name: "Plataform"
 * /plataforms/list:
 *   get:
 *     tags:
 *       - Plataforms
 *     description: Returns all plataforms
 *     produces:
 *       - application/json
 *     responses:
 *       200:
 *         description: An array of plataforms
 *
 */

router.get('/',settingHandlers.list);

/**
 *@swagger
 * /plataforms/magento:
 *   post:
 *     tags:
 *       - Plataforms
 *     description: Returns all plataforms
 *     produces:
 *       - application/json
 *     parameters:
 *       - name: plataform
 *         description: Puppy object
 *         in: body
 *         required: true
 *         schema:
 *           $ref: "#/definitions/Plataform"
 *     responses:
 *       200:
 *         description: success
 * 
 */

//create and update magento plataform
router.post('/magento',settingHandlers.setMagento);

//create and update mercado livre plataform
router.post('/mercadolivre',settingHandlers.setMercadoLivre);

//get plataform
router.get('/:id',settingHandlers.getPLataformById);

//delete plataform
router.delete('/:id',settingHandlers.delPlataform);

//get orders status mapped for mercado livre
router.get('/:id/orderStatus',settingHandlers.getOrderStatus);

//update orders status mapped for mercado livre
router.put('/:id/orderStatus',settingHandlers.updateOrderStatus);

//auth mercado livre
router.get('/mercadolivre/auth',settingHandlers.authMercadoLivre);

//should be removed
/* router.get('/mercadolivre/:id',settingHandlers.getMercadoLivre);
router.get('/magento/:id',settingHandlers.getMagento); */


module.exports = router;