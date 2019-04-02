const defaultFields = ['name','description','qty','sku','weight','price','status'];

//return options
const mapOptions = (options, value)=>{
    return options.reduce((option, current)=> current.value==value? option = current.ml: option,'');
}

//return value of attribute
const mappingAttributes = (mappedAt, attributes) =>{
    let value = attributes.reduce((acum, current)=>current.key==mappedAt.hoboxName? acum=current.value: acum,'');
    if(mappedAt.options){
     value = mapOptions(mappedAt.options,value);
    }
    return value;
}


const mapCategories = (item,mappedCategories) => {
    let reducer  = function(cat,current){
      for(let i = 0; i < item.categories.length;i++){
        if(item.categories[i].id == current.hobox)
          cat = current.marketplace;
      }
      return cat;
    };
    let categoryId = mappedCategories? mappedCategories.reduce(reducer, null) : null;
    return {
      name: 'ProductData',
      value: categoryId
    }
  
};

const mapItemforMarketplace = (item, mappedAttributes, mappedCategories) =>{
    let categoryMapped = mapCategories(item,mappedCategories);
    //let itemId = getItemId(item);  
  
    let itemMapped =  mappedAttributes.map((mappedAt) => {
     if(defaultFields.includes(mappedAt.hoboxName)){
        return {
          name:mappedAt.marketplaceName,
          value: mappedAt.options ? mapOptions(mappedAt.options,item[mappedAt.hoboxName]) : item[mappedAt.hoboxName]
        }
      }
      else
        return {
          name:mappedAt.marketplaceName,
          value: mappingAttributes(mappedAt, item.attributes)
        }
    });
  
    itemMapped.push(categoryMapped);//add category mapped
    //itemId ? itemMapped.push(itemId) : null; //add id of product if exist on mercado livre
  
    return itemMapped;
};
  



exports.itemToAmazon = (products, mappedAttributesMarketplace, mappedCategories, configuration=null) =>{
    let itemsMapped = products.map(item=>mapItemforMarketplace(item, mappedAttributesMarketplace,mappedCategories));
     return itemsMapped;

    
    
   /*  mapItemToAmazonFormat
    mapAttributes
    mapCategories */



}