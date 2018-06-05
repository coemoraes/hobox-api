const logger = require('../../../service/winston');

module.exports = async function(req, res){
  let db = req.db;
  categories = [];
  let result = [];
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
          logger.error({message: err, meta:{resource:'attribute', origin:'hobox', destiny:'hobox', owner: ownerId, action:'sync default attributes' } });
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
            logger.error({message: err, meta:{resource:'attribute', origin:'hobox', destiny:'hobox', owner: ownerId, action:'sync attributes' } });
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