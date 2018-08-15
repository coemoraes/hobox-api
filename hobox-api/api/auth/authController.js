'use strict';
const jwt = require('jsonwebtoken'),
bcrypt = require('bcrypt-nodejs');
const User = require('../user/userModel');
const smtpTransport = require('../../service/smtpTransport');
let email = process.env.MAILER_EMAIL_ID || 'rogeres19@gmail.com';

exports.sign_in = function(req, res) {
    var db = req.db;
    const key = req.app.get('superNode-auth');
    const currentEmail = req.body.credentials.email.trim();
    const currentPassword =  req.body.credentials.password.trim();

    db.collection('user').findOne({ email: currentEmail},
        function(err, user) {
            if (err) throw err;
            if (!user || !bcrypt.compareSync(currentPassword, user.password)) {
                return res.status(401).json({ message: 'Authentication failed. Invalid user or password.' });
            }
            return res.json({ username: user.name, token: jwt.sign({ email: user.email, fullName: user.name, _id: user._id },key/* , { expiresIn: 24*60*60 } */) });
        }
    );
};

exports.authotizarionMercadoLivre = function(req, res){
    var db = req.db;
    const mercadolivreCredentials = req.mercadolivreCredentials;
    const app = require('../../app');
    let code = req.query.code;
    const meli = require('mercadolibre');
    const baseUrl  = req.protocol + '://' + req.headers.host;
    const clientUrl = app.settings.clientUrl;
    var meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret);
    meliObject.authorize(code, baseUrl+'/login/plataforms/mercadolivre/authorization',
        function(err, result){
            if(err)
               return res.send(err);
            else{
               meliObject.get('users/me',function(err, user){
                   if(err)
                        res.send(err);
                   else{
                        db.collection('plataform').save({
                            _id: user.id,
                            plataform:'mercadolivre',
                            settings: {
                                seller: user.id,
                                email: user.email,
                                nickname: user.nickname,
                                accessToken: result.access_token,
                                refreshToken: result.refresh_token
                            },
                            owner: ''
                        }, function(err, ml) {
                                if (err) {
                                    return res.status(400).send({
                                        message: err
                                    });
                                } else {
                                    return  res.redirect(clientUrl+'/mercadolivre/'+user.id+'/'+user.email+'/'+user.nickname);
                                }
                        });
                    }
                });
            }
        }
    );


};

exports.forgotPassword = async function(req, res) {
    let result = await User.getUserByEmail(req.body.email);
    console.log('result',result);

    if(result && result.type == true){
      User.setResetPasswordToken(result.user,cb)
    }
    else
      res.status(422).send('User not found.');

    function cb(err,user){
      if(err || user==null)
        return res.status(422).json({ message: err });
      else
        sendEmail(user)
    }

    function sendEmail(user) {
      const data = {
        to: user.email,
        from: email,
        template: 'forgot-password-email',
        subject: 'Password help has arrived!',
        context: {
          url: 'http://localhost:3000/auth/reset_password?token=' + user.resetPasswordToken,
          name: user.name
        }
      };

      smtpTransport.sendMail(data, function(err) {
        if (!err) {
          return res.json({ message: 'Kindly check your email for further instructions' });
        } else {
          return res.status(422).json({ message: err });
        }
      });
    }

};