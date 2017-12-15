var express = require('express');
var router = express.Router();
var settingHandlers = require('../controllers/settingController');

router.get('/orderStatus/:id',settingHandlers.getOrderStatus);
router.put('/orderStatus/:id',settingHandlers.updateOrderStatus);
router.post('/magento',settingHandlers.setMagento);
router.get('/magento/:id',settingHandlers.getMagento);
router.delete('/:id',settingHandlers.delPlataform);
router.get('/list',settingHandlers.list);
router.get('/mercadolivre/auth',settingHandlers.authMercadoLivre);
router.post('/mercadolivre/',settingHandlers.setMercadoLivre);
router.get('/mercadolivre/:id',settingHandlers.getMercadoLivre);

module.exports = router;