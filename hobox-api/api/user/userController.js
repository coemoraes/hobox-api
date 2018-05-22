'use strict';
const User = require('./userModel');

exports.register = async function(req, res) {
  const user = {
    email : req.body.email,
    password: req.body.password,
    fullName: req.body.fullName
  };

  let result = await User.checkUserExist(user);
  if(result)
    return res.status(400).send(result)

  result = await User.addUser(user);
  result.type && result.type == false ? res.status(400).send(result): res.json(result);
};


exports.loginRequired = function(req, res, next) {
  if (req.user) {
    next();
  } else {
    return res.status(401).json({ message: 'Unauthorized user!' });
  }
};

exports.list = async function(req, res) {
    let result = await User.getUserList();
    result.type && result.type == false ?
      res.status(400).send(result)
    :
      res.json(result);
};
