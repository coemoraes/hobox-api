var express = require('express');
var router = express.Router();
var userHandlers = require('../controllers/userController.js');

router.post('/signIn',userHandlers.sign_in);

module.exports = router;