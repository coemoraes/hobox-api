const meli = require('mercadolibre');

exports.updateAttribute =  function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  let id = req.params.id;
  let name = req.body.name;

  db.collection('attibute').findOneAndUpdate(
    { owner: ownerId, "attributes.name": name },
    { $set: { "attibute.$.label": label } },
    { returnOriginal: false },
     function(err, result) {
      if(err){
        return res.status(400).send({
          message: err
        });
      }else{
        return res.json(result.value);
      }
    }
  );
};



exports.syncAttributes = async function(req, res){
  let db = req.db;
  categories = [];
  var result = [];
  const ownerId = req.decoded._id;

  let defaultAttributes = [];
  defaultAttributes.push({name:'name',label:'Nome'});
  defaultAttributes.push({name:'description',label:'Descrição'});
  defaultAttributes.push({name:'sku',label:'SKU'});
  defaultAttributes.push({name:'status',label:'Status',options:[1,0]});
  defaultAttributes.push({name:'price',label:'Preço'});
  defaultAttributes.push({name:'qty',label:'Quantidade'});
  defaultAttributes.push({name:'categories',label:'Categorias'});
  defaultAttributes.push({name:'weight',label:'Peso'});
  defaultAttributes.push({name:'images',label:'Imagens'});

  defaultAttributes.map(att =>
    db.collection('attribute').update(
      { owner: ownerId, name: att.name },
      { $set: att },
      { upsert: true },
      function(err, result) {
        if(err){
            console.log(err);
        }else
          return;
      }
    )
);

  //agregate
  let attributes = await db.collection('product').aggregateAsync(
    {
      $match : { owner : ownerId }
    },
    {
      $unwind : "$attributes",
    },
    {
      $group: {
        _id: "$attributes.key",

        options: {$addToSet: "$attributes.value"}
      }
    }
    /* ,function(err, result){
      if(err)
        return res.json(err);
      else
        return res.json(result);
    } */

  );

  attributes.map(att =>
      db.collection('attribute').update(
        { owner: ownerId, name: att._id },
        { $set:
            {
              name: att._id,
              label: att._id,
              options: att.options
            }
        },
        { upsert: true },
        function(err, result) {
          if(err){
              console.log(err);
          }else
            return;
        }
      )
  );
  return res.json('synced');

  /* db.collection('product').find({owner: ownerId}).toArray(function (error, items) {
    if(error){
      return res.status(400).send({
        message: error
      });
    }
    else{
      items.map(elements =>
        elements.attributes.map(att =>
          db.collection('attribute').update(
            { owner: ownerId },
            { $addToSet:
                {
                   attributes: {
                      name: att.key,
                      label: att.key
                    }
                }
            },
            { upsert: true },
            function(err, result) {
              if(err){
                  console.log(err);
              }else
                return;
            }
          )
        )
      );
      return res.json('synced');
    }
  }); */
};

exports.getAttributes =  function(req, res){
  let db = req.db;
  var result = [];
  const ownerId = req.decoded._id;

  db.collection('attribute').find({ owner: ownerId }).toArray(function(err, items) {
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
       return res.json(items);
    }
  });
};

exports.getAttributesML = async function(req, res){
  let db = req.db;
  let mercadolivreCredentials = req.mercadolivreCredentials;
  let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret);

 /*  meliObject.get('/sites/MLB/listing_types',
      function(err,listingTypes){
          if(err)
              console.log(err);
          else{
              listingTypes =  listingTypes.map(a=> { return {label: a.id, value: a.name} });
              attributesML.push(
                {
                  name: "listing_type_id",
                  label: "Tipo de anuncio",
                  options: listingTypes
                }
              );
              return res.json(attributesML);
          }
      }
  ); */

  //const ownerId = req.decoded._id;

  let attributesML = [
    {
      name: "title",
      label: "Título"
    },
    {
      name: "seller_custom_field",
      label: "SKU"
    },
    {
      name: "description",
      label: "Descrição"
    },
    {
      name: "condition",
      label: "Estado do Produto",
      options: [
        {
          label: "Novo",
          value: 'new'
        },
        {
          label: "Usado",
          value: 'used'
        },
        {
          label: "Não especificado",
          value: "not_specified"
        }
      ]
    },
    {
      name: "available_quantity",
      label: "Quantidade"
    },
    {
      name: "price",
      label: "Preço"
    },
    {
      name: "promotional_price",
      label: "Preço promocional"
    },
    {
      name: "status",
      label: "Status",
      options: [
        {
          label: "Pausado",
          value: 'paused'
        },
        {
          label: "Ativo",
          value: 'active'
        }
      ]
    },
    {
      name: "video_id",
      label: "ID Vídeo Youtube"
    },

/*     {
      name: "buying_mode",
      label: "Modo de pagamento"
    }, */
    {
      name: "warranty",
      label: "Garantia"
    },
    {
      name: "weight",
      label: "Peso"
    },
    {
      name: "dimensions.height",
      label: "Altura"
    },
    {
      name: "dimensions.width",
      label: "Largura"
    },
    {
      name: "dimensions.length",
      label: "Comprimento"
    },
    /* {
      name: "shipping_mode",
      label: "Modo de Entrega",
      options: [
        {
          label: 'Não especificado',
          value: 'not_specified'
        },
        {
          label: 'A combinar',
          value: 'custom'
        },
        {
          label: 'ME1',
          value: 'me1'
        },
        {
          label: 'Me2',
          value: 'me2'
        }
      ]
    }, */
 /*    {
      name: "express_free_shipping",
      label: "Frete grátis (expresso)"
    },
    {
      name: "normal_free_shipping",
      label: "Frete grátis (normal)"
    },
    {
      name: "custom_free_shipping",
      label: "Frete grátis (a combinar)"
    }, */
    {
      name: "shipping.local_pick_up",
      label: "Retirada na Loja",
      options: [
        {
          label: 'Sim',
          value: true
        },
        {
          label: 'Não',
          value: false
        }
      ]
    },
    /* {
      name: "listing_type_id",
      label: "Tipo de anuncio",
      options: [
        {
          label: 'Premium',
          value: 'gold_pro'
        },
        {
          label: 'Clássico',
          value: 'gold_special'
        },
        {
          label: 'Grátis',
          value: 'free'
        }
      ]
    }*/
  ];

  return res.json(attributesML);

};