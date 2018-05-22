'use strict';
//var mongoose = require('mongoose'),
  var jwt = require('jsonwebtoken'),
  bcrypt = require('bcrypt-nodejs');
 // User = mongoose.model('User');

exports.register = function(req, res) {
  var db = req.db;
  let currentEmail = req.body.email.trim();
  let currentPassword = req.body.password.trim();

  db.collection('user').findOne({email: currentEmail},
    function(err, user) {
        if (err) {
            res.json({
                type: false,
                data: "Error occured: " + err
            });
        } else {
            if (user) {
                res.json({
                    type: false,
                    data: "User already exists!",
                    //user: user
                });
            } else {
                let salt = bcrypt.genSaltSync(10);
                let hash_password = bcrypt.hashSync(currentPassword, salt);
                db.collection('user').save({fullName: req.body.fullName, email: currentEmail, password: hash_password}, function(err, user) {
                    if (err) {
                    return res.status(400).send({
                        message: err
                    });
                    } else {
                    user.hash_password = undefined;
                    return res.json(user);
                    }
                });
            }
        }
    });
};

exports.loginRequired = function(req, res, next) {
  if (req.user) {
    next();
  } else {
    return res.status(401).json({ message: 'Unauthorized user!' });
  }
};

exports.list =  function(req, res) {
    var db = req.db;
    db.collection('user').find().toArray(function (err, items) {
        if(err){
            return err;
        }
        let user  = items.map(function(item){
            return {
                _id: item._id,
                name: item.fullName,
                email: item.email

            }
        })
        res.json(user);

    });
};
