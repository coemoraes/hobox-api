'use strict';
const jwt = require('jsonwebtoken'),
bcrypt = require('bcrypt-nodejs');

exports.sign_in = function(req, res) {
    var db = req.db;
    const key = req.app.get('superNode-auth');
    //console.log(req.body);
    //clear body request
    const currentEmail = req.body.credentials.email.trim();
    const currentPassword =  req.body.credentials.password.trim();

    db.collection('user').findOne({ email: currentEmail},
        function(err, user) {
            if (err) throw err;
            if (!user || !bcrypt.compareSync(currentPassword, user.password)) {
                return res.status(401).json({ message: 'Authentication failed. Invalid user or password.' });
            }
            return res.json({ username: user.fullName, token: jwt.sign({ email: user.email, fullName: user.fullName, _id: user._id },key/* , { expiresIn: 24*60*60 } */) });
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