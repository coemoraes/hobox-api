const magento = require('../../../service/magento');
const helper = require('../helper');
const db = require('../../../service/db');
const logger = require('../../../service/winston');
const syncLog = require('../../../service/syncLog');

//sync products
module.exports = async function(platform,isFullSync=false,callback){
  const ownerId =  platform.owner;

  if(isAllowedReceiveProductsFromMagento(platform)){
      magento(platform).xmlrpc.auto.integrator.product.items('default', getDatetimeLastSync(), null,
          async function(err, result){
              if(err)
                callback(err.message,null);
              else{
                await updateProducts(result);
                await setLastTimeSyncAction();
                callback(null,'ok');
              }
          }
      );
  }else{
    callback('Verifique as configurações de sincronização',null);
  }

  function isAllowedReceiveProductsFromMagento(platform){
    return platform.syncConfig && platform.syncConfig.product.receive.value;
  }

  function getDatetimeLastSync(){
    return platform.syncConfig && platform.syncConfig.product.receive.lastModified && isFullSync==false?
      platform.syncConfig.product.receive.lastModified
    : null;
  }

  async function updateProducts(result){
      const cat = await db.collection('category').findOneAsync({ owner: ownerId });
      if(!cat)
        return callback('there are not categories',null);
      const categories = cat.categories;
      result.map(async function(product){
          let categoriesCurrent = product.attributes.filter(obj=> helper.getValue('categories',obj)).map(obj => { return obj.value.replace(/\s/g,'').split(";"); } )[0]
          let filtered = [];

          if(categoriesCurrent){
            filtered = categories.filter(f => categoriesCurrent.includes(f.id));
          }
          const priceCurrent = parseFloat(product.attributes.filter(obj => helper.getValue('price',obj)).map(obj => { return obj.value } )[0]);

          product = {
            owner: ownerId,
            id: product.attributes.filter(obj => helper.getValue('product_id',obj))[0].value,
            sku: product.attributes.filter(obj => helper.getValue('sku',obj))[0].value,
            status: product.attributes.filter(obj => helper.getValue('status',obj))[0].value,
            name: product.attributes.filter(obj => helper.getValue('name',obj))[0].value,
            description: product.attributes.filter(obj => helper.getValue('description',obj))[0].value,
            weight: parseFloat(product.attributes.filter(obj => helper.getValue('weight',obj)).map(obj => { return obj.value } )[0]),
            images: product.image_urls,
            categories: filtered,
            attributes: product.attributes.filter(obj => helper.getAttributes(obj)),
            option_attributes: product.multiselect_attributes,
            price: !isNaN(priceCurrent) ? priceCurrent : 0
          };


          try{
            //save product
            let result = await db.collection('product').updateAsync(
                { id: product.id, owner: ownerId },
                { $set: product },
                { upsert: true }
            );

            if(result.result.nModified > 0){
              setLastTimeUpdated(product);
              syncLog.log({origin: 'magento', destiny:'hobox',id: product.id, resource:'product', status:'success', owner: product.owner, message:'product updated'})
            }
            else if(result.result.upserted){
              syncLog.log({origin: 'magento', destiny:'hobox',id: product.id, resource:'product', status:'success', owner: product.owner, message:'product inserted'})
              logger.info({message:'created', meta:{resource:'product', origin:'magento', id: product.id, action:'create', destiny:'hobox', owner: ownerId} } );
            }
          }catch(err){
            logger.error({message: err, meta:{resource:'product', origin:'magento', destiny:'hobox', status: 'error', owner: ownerId, action:'update product' } })
            syncLog.log({origin: 'magento', destiny:'hobox',id: product.id, resource:'product', status:'error', owner: product.owner, message: err.message})
          }

      });
  }

  function setLastTimeUpdated(product){
    db.collection('product').update(
      { id: product.id, owner: ownerId },
      {
        $currentDate: {
          lastModified: true
        },
        $set: product
      },
      { upsert: false },
      function(err, result){
        err ?
          logger.error({message: err, meta:{resource:'product', origin:'magento', destiny:'hobox', status: 'error', owner: ownerId, action:'update product' } })
        :
          logger.info({message: 'updated', meta:{resource:'product', origin:'magento', destiny:'hobox', status: 'success', owner: ownerId, action:'update product' } });
        }
    );

  }

  async function setLastTimeSyncAction(){
    await db.collection('plataform').updateAsync(
      { _id: platform._id},
      { $set : {'syncConfig.product.receive.lastModified': new Date() }  },
      { upsert: false }
    );
  }


}
