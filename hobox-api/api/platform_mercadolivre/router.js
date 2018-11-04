var express = require('express');
var router = express.Router();
const  auth= require('./controller/platform.auth');
const  save= require('./controller/platform.save');

//create and update mercado livre plataform
router.post('/mercadolivre',save);

//auth mercado livre
router.get('/mercadolivre/auth',auth);


module.exports = router;