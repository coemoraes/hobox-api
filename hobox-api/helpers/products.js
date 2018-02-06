/* Helpers for products controllers */

exports.getValue = function getValue(attribute, obj){
  if(attribute==obj.key)
    return obj.value;
}

exports.getAttributes =  function(obj){
  if(obj.key!='status' &&
      obj.key!='price' &&
      obj.key!='name' &&
      obj.key!='sku' &&
      obj.key!='product_id' &&
      obj.key!= 'description' &&
      obj.key!= 'weight'
    )
      return obj;
}