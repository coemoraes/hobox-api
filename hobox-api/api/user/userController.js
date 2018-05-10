'use strict';
//var mongoose = require('mongoose'),
  var jwt = require('jsonwebtoken'),
  bcrypt = require('bcrypt-nodejs');
 // User = mongoose.model('User');

exports.register = function(req, res) {
  var db = req.db;
  db.collection('user').findOne({email:req.body.email}, 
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
                    user: user
                });
            } else { 
                var salt = bcrypt.genSaltSync(10); 
                var hash_password = bcrypt.hashSync(req.body.password, salt);            
                db.collection('user').save({fullName: req.body.fullName, email:req.body.email, password: hash_password}, function(err, user) {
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
