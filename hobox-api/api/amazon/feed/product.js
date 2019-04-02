const parser = require('./parser/product');
const Product = require('../../product/model');
const Platform = require('../../platform/model');

module.exports = async (req,res) => {
  const ownerId = req.decoded._id;
  const selectedProductsSkus = ["252","125","119"];
  let platform = await Platform.get(ownerId,'amazon');
  if(!platform)
    return res.send('platform is not exist');
  const mappedCategories = platform.mappedCategories;
  const mappedAttributes = platform.mappedAttributes;
  let productsForSend = await Product.findByOwnerAndSkus(ownerId,selectedProductsSkus);
  const productsParsed = parser.itemToAmazon(productsForSend,mappedAttributes,mappedCategories);
  return res.send(productsParsed);

};