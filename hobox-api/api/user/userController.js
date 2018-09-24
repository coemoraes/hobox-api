'use strict';
const User = require('./userModel');
const jwt = require('jsonwebtoken');

exports.recoverAccount = async function(req,res){
  const _id = req.decoded._id;
  const userPassword = req.body.userPassword;
  let result = await User.recoverAccount(_id,userPassword);
  console.log(result);
  return result.type == false ?
      res.status(400).send(result)
    :
      res.json(result);

};

exports.register = async function(req, res) {
  const user = req.body.user;
  const key = req.app.get('superNode-auth');
  console.log('user',user);
  let result = await User.checkUserExist(user);
  if(result)
    return res.status(400).send(result)

  result = await User.addUser(user);
  result.type && result.type == false ?
    res.status(400).send(result):
    res.json({ username: result.value.name, token: jwt.sign({ email: result.value.email, fullName: result.value.name, _id: result.value._id },key/* , { expiresIn: 24*60*60 } */) });
};

exports.softDeleteAccount = async function(req,res){
  const _id = req.decoded._id;
  const userPassword = req.body.userPassword;
  let result = await User.softDeleteAccount(_id,userPassword);
  if(result.type == false)
      return res.status(401).send(result);
  else
     return res.json(result);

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
    return result.type && result.type == false ?
      res.status(400).send(result)
    :
      res.json(result);
};


exports.getCurrentUser = async function(req, res) {
  const _id=  req.decoded._id;
  let result = await User.getCurrentUser(_id);
  result.type && result.type == false ?
    res.status(400).send(result)
  :
    res.json(result);
};

exports.updateCurrentUser = async function(req, res) {
  const _id = req.decoded._id;
  const currentUser = req.body.user;
  let result = await User.updateCurrentUser(_id,currentUser);
  result.type && result.type == false ?
    res.status(400).send(result)
  :
    res.json(result);
};


exports.updatePasswordUser = async function(req, res) {
  const _id = req.decoded._id;
  const userPassword = req.body.userPassword;
  let result = await User.updatePasswordUser(_id,userPassword);
  if(result.type==false){
    res.status(400);
    res.statusMessage = result.message;
    res.send();
    }
  else
    res.json(result);
};
