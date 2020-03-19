const magento = require('../../../service/magento');
const helper = require('../helper');
const db = require('../../../service/db');
const Product = require('../model');
const Category = require('../../category/model');


//sync products
module.exports = async function(platform,isFullSync=false,callback){
  const ownerId =  platform.owner;
  if(isAllowedReceiveProductsFromMagento(platform)){
    resolveAllRequest()
    .then((result)=>result.map((l)=>actionsUpdate(l.products)))
    .then(()=>callback(null,'ok'))
    .catch(()=>callback('Falha na sincronização',null));
  }else{
    callback('Verifique as configurações de sincronização',null);
  }

  async function actionsUpdate(result){
    await deleteAllProducts();
    await updateProducts(result);
    await setLastTimeSyncAction();
  }
  

  async function resolveAllRequest() {
    let result = [];
    let res = await request(0);
    let pageTotal = Math.ceil(res.total/res.limit);
    for(let page=0;page<=pageTotal;page++){
        result[page] = await request(page);
    }
    
    return result
  }

  async function request(page) {
    return new Promise((resolve, reject) => {
        magento(platform).xmlrpc.auto.integrator.product.items('default', getDatetimeLastSync(), null,page,
        async function(err, result){
            if(err){
              return reject(err);
            }
            else{
              resolve(result);
            }
          }
        );
     });
  }

  function isAllowedReceiveProductsFromMagento(platform){
    return platform.syncConfig && platform.syncConfig.product.receive.value;
  }

  function getDatetimeLastSync(){
    return platform.syncConfig && platform.syncConfig.product.receive.lastModified && isFullSync==false?
      platform.syncConfig.product.receive.lastModified
    : null;
  }

  async function deleteAllProducts(){
    if(isFullSync==true)
      await Product.deleteAll(ownerId);
    console.log('detele items');
  }

  async function updateProducts(result){
    console.log('update items');

      const categories = await Category.get(ownerId);
      if(!categories)
        return callback('there are not categories',null);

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

          Product.save(ownerId,product);
      });
  }

  async function setLastTimeSyncAction(){
    await db.collection('plataform').updateAsync(
      { _id: platform._id},
      { $set : {'syncConfig.product.receive.lastModified': new Date() }  },
      { upsert: false }
    );
  }

}
