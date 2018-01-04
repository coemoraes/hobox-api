var express = require('express');
var router = express.Router();

/**
*@swagger
* securityDefinitions:
*   Bearer:
*        type: apiKey
*        name: Authorization
*        in: header
*
*/

/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('index', { title: 'Express' });
});

module.exports = router;
