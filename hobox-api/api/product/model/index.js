const db = require('../../../service/db');
const logger = require('../../../service/winston');
const syncLog = require('../../../service/syncLog');
const Product = db.collection('product');


exports.save = async (ownerId, product) => {

  const  setLastTimeUpdated = async (product) => {
    try{
      await Product.updateAsync(
        { id: product.id, owner: ownerId },
        {
          $currentDate: { lastModified: true },
          $set: product
        },
        { upsert: false }
      );

      logger.info({message: 'updated', meta:{resource:'product', origin:'magento', destiny:'hobox', status: 'success', owner: ownerId, action:'update product' } });
    } catch(err){
        logger.error({message: err, meta:{resource:'product', origin:'magento', destiny:'hobox', status: 'error', owner: ownerId, action:'update product' } })
    }
  };

  try{
    let result = await Product.updateAsync(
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


};

exports.updateStock = async (ownerId,product) => {
  try{
    let current = await Product.updateAsync(
        { id: product.product_id, owner: ownerId },
        { $set : { qty: parseInt(product.qty) } },
        { upsert: false }
    );

    if(current.result.nModified > 0 || current.result.upserted){
        logger.info({message: 'updated', meta:{resource:'stock', origin:'magento', destiny:'hobox', status: 'success', owner: ownerId, action:'update stock' } });
        syncLog.log({origin: 'magento', destiny:'hobox',id: product.id, resource:'stock', status:'success', owner: ownerId, message:'stock updated'});
    }
  }catch(err){
    logger.error({message: err, meta:{resource:'stock', origin:'magento', destiny:'hobox', status: 'error', owner: ownerId, action:'update stock' } })
  }

};

exports.findByOwner = async (ownerId) => {
  try{
    let result = await db.collection('product').find({ owner: ownerId }).toArrayAsync();
    return result;
  }
  catch(err){
    return { error: true, message: err.message }
  }
};

exports.findByOwnerAndSku = async (ownerId, sku) => {
  try{
    let result = await db.collection('product').findOneAsync({ owner: ownerId, sku: sku });
    return result;
  }
  catch(err){
    return { error: true, message: err.message }
  }
};

exports.findAll = async (ownerId, filter, sortBy, limit, page) => {

  try{
    const count =  await db.collection('product').find({ owner: ownerId, $and: filter }).countAsync();
    const tpages = Math.ceil(count/limit);
    const products = await db.collection('product').find({ owner: ownerId, $and: filter }).sort(sortBy).limit(limit).skip(page).toArrayAsync();
    return { products: products, total: count, pages: tpages }
  }catch(err){
    return { error: true, message: err.message }
  }

};