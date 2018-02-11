const helper = require('../helpers/index');
const mappingController = require('../controllers/mappingController');
const categoriesController = require('./categoriesController');

exports.setMagento = function(req, res){
    let db = req.db;
    var fs = require("fs");
    const ownerId = req.decoded._id;

    let plataform = {
        owner: ownerId,
        plataform: req.body.plataform.plataform,
        settings: req.body.plataform.settings,
        port: "443"
    };
    console.log(plataform);

    if(plataform.settings.url &&  plataform.settings.url_api && plataform.settings.username && plataform.settings.password){
        db.collection('plataform').update(
            { owner: ownerId, plataform:'magento' },
            plataform,
            { upsert: true },
            function(err, plataform) {
                if (err) {
                    console.log(err);
                }else {
                    if (plataform) {
                        /* let config = {
                            host:  plataform.settings.url,
                            port: "443",
                            xmlrpc_path: plataform.settings.url_api,
                            login: plataform.settings.username,
                            pass: plataform.settings.password
                        }; */
                        categoriesController.syncCategories(req,res);

                    /*fs.writeFile("./config.json",JSON.stringify(config) , (err) => {
                        if (err) {
                            console.error(err);
                            return;
                        };
                        console.log("File has been created");
                    });*/
                    }
                    else{
                        console.log('There is not a plataform');
                    }
                }
            }
        );


            //res.json({status:'ok'});
    }else{
        res.status(400).json({
            status: 'fail',
            message: 'dados incompletos'
        });
    }

  };

   //should be removed
  exports.getMagento = function(req, res){
    let db = req.db;
    const ownerId = req.decoded._id;
    db.collection('plataform').findOne({_id: JSON.parse(req.params.id), owner: ownerId}, function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
                res.status(200).send(plataform);
            }
        }
    );
  };

exports.delPlataform = function(req, res){
    let db = req.db;
    const ownerId = req.decoded._id;
    const id  = JSON.parse(req.params.id);


    db.collection('plataform').deleteOne({_id: id, owner: ownerId}, function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
                res.status(200).send('ok');
            }
        }
    );
  };

exports.list = function(req, res){
    let db = req.db;
    //db.collection('plataform').drop();
    const ownerId = req.decoded._id;
    db.collection('plataform').find({owner: ownerId}).toArray(function(err, plataforms) {
            if (err) {
                res.status(400).send(err);
            }else {
               let result =  plataforms.map( function(plataform){
                    return ({
                        _id: plataform._id,
                        url: plataform.settings.url,
                        plataform: plataform.plataform
                    });
                });
                res.status(200).send(result);
            }
        }
    );
  };

exports.authMercadoLivre = function(req, res){
    let db = req.db;
    const mercadolivreCredentials = req.mercadolivreCredentials;
    res.json("http://auth.mercadolivre.com.br/authorization?response_type=code&client_id=" +  mercadolivreCredentials.clientId);
  }

exports.setMercadoLivre = function(req, res){
    let db = req.db;
    const ownerId = req.decoded._id;
    const id  = JSON.parse(req.body.plataform._id);
    const emailMl  = req.body.plataform.settings.email;
    let mappingOrderStatus = helper.mapping.mercadolivreStatus();
    //console.log(mappingOrderStatus);
    db.collection('plataform').findOne({_id: id},
        function(err, plataform){
        if(err)
            return res.send(err);
        else{
            plataform.owner = ownerId;
            plataform.mappedOrderStatus = mappingOrderStatus;
            if(plataform.settings.email != emailMl)
                res.send('error');
            db.collection('plataform').save(plataform, function(err, result){
                if(result){
                    mappingController.getCategories(req, plataform);
                    res.send('updated');
                }
            })
        }
    });
  };

  //should be removed
exports.getMercadoLivre = function(req, res){
    let db = req.db;
    const id  = JSON.parse(req.params.id);
    const ownerId = req.decoded._id;
    db.collection('plataform').findOne({_id: id, owner: ownerId}, function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
                res.status(200).send(plataform);
            }
        }
    );
  };

exports.getPLataformById = function(req, res){
            let db = req.db;
            const ObjectId = require('mongodb').ObjectId;
            const id  = req.params.id;
            console.log(id);
            const ownerId = req.decoded._id;
            db.collection('plataform').findOne({_id: ObjectId(id), owner: ownerId}, function(err, plataform) {
                    if (err) {
                        res.status(400).send(err);
                    }else {
                        console.log(plataform);
                        res.status(200).send(plataform);
                    }
                }
            );
};


exports.getOrderStatus = function(req, res){
    let db = req.db;
    const id  = JSON.parse(req.params.id);
    const ownerId = req.decoded._id;
    db.collection('plataform').findOne({_id: id, owner: ownerId}, function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
                if(plataform)
                    res.status(200).send({mappedStatus:plataform.mappedOrderStatus, hoboxStatus: helper.mapping.hoboxStatus});
                else
                    res.status(200).send(plataform);
            }
        }
    );
  };

exports.updateOrderStatus = function(req, res){
    let db = req.db;
    const id  = JSON.parse(req.params.id);
    const ownerId = req.decoded._id;
    const orderStatusUpdated = req.body.mappedStatus;
    db.collection('plataform').update(
        { _id: id, owner: ownerId },
        {
            $set:{mappedOrderStatus: orderStatusUpdated}
        },
        function(err, result) {
            if (err) {
                res.status(400).send(err);
            }else
               res.status(200).send('updated');
        }
    );
  };