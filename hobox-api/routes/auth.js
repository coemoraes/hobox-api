var express = require('express');
var router = express.Router();
var authHandlers = require('../controllers/authController');

router.post('/signIn',authHandlers.sign_in);
router.get('/plataforms/mercadolivre/authorization',authHandlers.authotizarionMercadoLivre);
//router.get('/plataforms/mercadolivre/accesstoken',authHandlers.getMercadoLivreAccessToken);


module.exports = router;