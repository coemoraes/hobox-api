const helper = require('../helpers/index');
const fs = require('fs');
const meli = require('mercadolibre');
const magento = require('../lib/magento.js');

exports.getOrderStatusMagento = function(req, res){
    let db =  req.db;
    const _emailCurrent = req.decoded.email;
    const ownerId = req.decoded._id;

    db.collection('plataform').findOne({owner: _emailCurrent, plataform:'magento'},
        function(err,currentPlataform){
            if(err)
                console.log(err);
            else{
                const _config = helper.magento.getConfig(currentPlataform);
                magento(_config).xmlrpc.auto.integrator.order.listStatus(function(err, status){
                    if(err){
                        console.log(err);
                    }else{
                        db.collection('ordersMagentoStatus').update(
                            { owner: ownerId },
                            { owner: ownerId,
                              status
                            },
                            { upsert:true },
                            function(err, result){
                                if(err)
                                    console.log(err);
                                else
                                    return res.json(status);
                            }
                        );
                    }
                });
            }
        }
    );
};

exports.getCategories =  function(req, plataform){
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

};

let getChildremCategories = function(category, meliObject){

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

};

exports.getProductFromML = async function(req, res){
    const mercadolivreCredentials = req.mercadolivreCredentials;
    const ownerId = req.decoded._id;
    let marketplace = await req.db.collection('plataform').findOneAsync(
        { plataform: 'mercadolivre', owner: ownerId }
    );
    let meliObject = new meli.Meli(
        mercadolivreCredentials.clientId,
        mercadolivreCredentials.clientSecret,
        marketplace.settings.accessToken,
        marketplace.settings.refreshToken
    );
    meliObject.get(`/items/MLB801750120`,{},
        function(err, result){
            if(err)
                res.json(err);
            else{
                res.json(result);
            }

        }
    );


};
