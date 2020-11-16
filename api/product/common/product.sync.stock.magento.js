const magento = require("../../../service/magento");
const db = require("../../../service/db");
const Product = require("../model");
//const util = require('util');

module.exports = async function (platform, cb) {
  if (isAllowedReceiveStockFromMagento(platform)) {
    const ownerId = platform.owner;
    let products = await Product.findByOwner(ownerId);
    if (products.error) return cb(products.message, null);

    let productsIds = products.map((product) => {
      return product.id;
    });
    const productsWithVariations = products.filter(p => p.variations);
    let productsIdsVariations = getProductsIdsVariations(productsWithVariations);
    productsIds.concat(productsIdsVariations);

    magento(platform).xmlrpc.auto.integrator.stock.list(
      productsIds,
      async function (err, result) {
        if (err) {
          console.log(err);
          cb(err, null);
        } else {
          //console.log(util.inspect(result, { maxArrayLength: null }));
          await updateStock(result, ownerId);
          setLastTimeSyncAction();
          cb(null, "ok");
        }
      }
    );
  }

  function getProductsIdsVariations(products) {
    let variationIds = [];
    products.filter((p) => {
      return p.variations.reduce((acum, e) => {
        variationIds.push(e.id);
      }, false);
    });

    return variationIds;
  }

  async function setLastTimeSyncAction() {
    await db
      .collection("plataform")
      .updateAsync(
        { _id: platform._id },
        { $set: { "syncConfig.stock.receive.lastModified": new Date() } },
        { upsert: false }
      );
  }

  function isAllowedReceiveStockFromMagento(platform) {
    return platform.syncConfig && platform.syncConfig.stock.receive.value;
  }

  async function updateStock(result, ownerId) {
    result.map(async (product) => {
      await Product.updateStock(ownerId, product);
    });
  }
};
