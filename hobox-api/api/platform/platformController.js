const helper = require('../../helpers/index');
const categoriesController = require('../category/categoryController');
const ObjectId = require('mongodb').ObjectId;
const meli = require('mercadolibre');

exports.setMagento = function(req, res){
    let db = req.db;
    var fs = require("fs");
    const ownerId = req.decoded._id;

    let plataform = {
        owner: ownerId,
        plataform: req.body.plataform.plataform,
        settings: req.body.plataform.settings,
        port: 443
    };
    plataform.settings.url_api = plataform.settings.url_api.match(/^\//)? plataform.settings.url_api : '/'+plataform.settings.url_api;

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


exports.delPlataform = function(req, res){
    let db = req.db;
    const ownerId = req.decoded._id;
    const id = req.params.id.length === 24 ? ObjectId(req.params.id) : JSON.parse(req.params.id);

    db.collection('plataform').deleteOne({_id: id, owner: ownerId}, function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
                res.status(200).send('plataform deleted');
            }
        }
    );
  };

exports.list = function(req, res){
    let db = req.db;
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


module.exports.setMercadoLivre = function(req, res){
    let db = req.db;
    const ownerId = req.decoded._id;
    const idClient  = JSON.parse(req.body.plataform._id);
    const emailMl  = req.body.plataform.settings.email;
    let mappingOrderStatus = helper.mapping.mercadolivreStatus();
    let mappedAttributesDefault = helper.mapping.mappedAttributesDefault();
    db.collection('plataform').findOne({_id: idClient},
        function(err, plataform){
        if(err)
            return res.send(err);
        else{
            plataform.owner = ownerId;
            plataform.mappedOrderStatus = mappingOrderStatus;
            plataform.mappedAttributes = mappedAttributesDefault;
            if(plataform.settings.email != emailMl)
                res.send('error');
            db.collection('plataform').update(
                { _id: idClient },
                plataform,
                function(err, result){
                if(result){
                    module.exports.getCategories(req, plataform);
                    res.send('updated');
                }
            })
        }
    });
  };


exports.getPLataformById = function(req, res){
    let db = req.db;
    const id = req.params.id.length === 24 ? ObjectId(req.params.id) : JSON.parse(req.params.id);
    const ownerId = req.decoded._id;
    db.collection('plataform').findOne({_id: id, owner: ownerId}, function(err, plataform) {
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
    const id = req.params.id.length === 24 ? ObjectId(req.params.id) : JSON.parse(req.params.id);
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
            $set: { mappedOrderStatus: orderStatusUpdated }
        },
        function(err, result) {
            if (err) {
                res.status(400).send(err);
            }else
               res.status(200).send('updated');
        }
    );
};

exports.updateMappedAttributes = function(req, res){
    let db = req.db;
    const id  = JSON.parse(req.params.id);
    const ownerId = req.decoded._id;
    console.log('req',req.body);
    const attributesUpdated =  req.body.mappedAttributes;
    console.log(attributesUpdated);

    db.collection('plataform').update(
        { _id: id, owner: ownerId },
        {
            $set:{ mappedAttributes: attributesUpdated }
        },
        function(err, result) {
            if (err) {
                res.status(400).send(err);
            }else
               res.status(200).send('updated');
        }
    );
};

exports.getAttributesMapped = function(req, res){
    let db = req.db;
    var result = [];
    const ownerId = req.decoded._id;
    const id  = JSON.parse(req.params.id);

    db.collection('plataform').findOne({ _id: id, owner: ownerId },
        function(err, plataform) {
            if(err){
                return res.status(400).send({
                message: err
                });
            }
            else{
                if(plataform.mappedAttributes){
                    console.log(plataform.mappedAttributes);
                    res.status(200).json(plataform.mappedAttributes);
                }
                else
                    res.status(400).send('error');
            }
        }
    );
};

exports.updateMappedCategories = async function(req, res){
    let db = req.db;
    const id  = JSON.parse(req.params.id);
    const ownerId = req.decoded._id;
    console.log('req',req.body);
    let mappedCategoriesUpdated =  req.body.mappedCategories;
    console.log(mappedCategoriesUpdated.hobox);

   await db.collection('plataform').updateAsync(
       { _id: id, owner: ownerId },
        {
             $pull:{
                mappedCategories : {
                    hobox: mappedCategoriesUpdated.hobox
                }
            }
        }
    );

    if(mappedCategoriesUpdated.marketplace==undefined)
        res.json('updated');
    else
        db.collection('plataform').update(
            { _id: id, owner: ownerId },
            {
                $addToSet: {
                    "mappedCategories": mappedCategoriesUpdated
                }
            },
            function(err, result){
                if(err)
                    res.send(err);
                else
                    res.json('updated');
            }
        );
};

exports.getCategoriesMapped = function(req, res){
    let db = req.db;
    var result = [];
    const ownerId = req.decoded._id;
    const id  = JSON.parse(req.params.id);


    db.collection('plataform').findOne(
        { _id: id, owner: ownerId },
        function(err, plataform) {
        if(err){
            return res.status(400).send({
            message: err
            });
        }
        else{
            if(plataform.mappedCategories){
                console.log(plataform.mappedCategories);
                res.status(200).json(plataform.mappedCategories);
            }
            else
                res.status(400).send('error');
        }
        }
    );
};

module.exports.getCategories =  function(req, plataform){
    let db = req.db;
    let mercadolivreCredentials = req.mercadolivreCredentials;
    const _emailCurrent = req.decoded.email;
    let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);

    meliObject.get('/sites/MLB/categories',
        function(err,result){
            if(err)
                console.log(err);
            else{
                let categories = result;
                categories.map(cat=> getChildremCategories(cat.id, meliObject));
                console.log(categories);
            }

        }
    );

    function getChildremCategories(category, meliObject){

        meliObject.get('/categories/'+category,
            function(err,result){
                if(err)
                    console.log(err);
                else{
                    console.log(result,'asd');
                    let categories = result.children_categories;
                    if(result.children_categories.length > 0 )
                        return categories;
                        categories.map(cat=>
                            {
                                getChildremCategories(cat.id)
                            }
                        )
                }

            }
        );
    }

};