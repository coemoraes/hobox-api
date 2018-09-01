var express = require('express');
var router = express.Router();
//var jwt = require("jsonwebtoken");
var userHandlers = require('./userController.js');


//add new user
router.post('/add',userHandlers.register);

//get all users
router.get('/all',userHandlers.list);

//get info about me
router.get('/me', userHandlers.getCurrentUser);

//update info about me
router.put('/', userHandlers.updateCurrentUser);

//update password
router.put('/password',userHandlers.updatePasswordUser);

//softDeleteAccount
router.put('/deactivate',userHandlers.softDeleteAccount);

//RecoverAccount
router.put('/recover',userHandlers.recoverAccount);


module.exports = router;








/* User.findOne({token: req.token}, function(err, user) {
            if (err) {
                res.json({
                    type: false,
                    data: "Error occured: " + err
                });
            } else {
                res.json({
                    type: true,
                    data: user
                });
            }
        }); */
//});
/*
    function ensureAuthorized(req, res, next) {
    var bearerToken;
        var bearerHeader = req.headers["authorization"];
        if (typeof bearerHeader !== 'undefined') {
            var bearer = bearerHeader.split(" ");
            bearerToken = bearer[1];
            req.token = bearerToken;
            next();
        } else {
            res.send(403);
        }
    } */


