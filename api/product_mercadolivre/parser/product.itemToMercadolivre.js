const defaultFields = ['name','description','qty','sku','weight','price','status'];

exports.itemToMercadolivre = function(products, mappedAttributesMarketplace, mappedCategories, configuration=null){
  let itemsMapped = products.map(item=>mapItemforMarketplace(item, mappedAttributesMarketplace,mappedCategories));
  itemsMapped = convertToMercadolivreFormat(itemsMapped);
  itemsMapped = !!configuration ? setConfiguration(itemsMapped,configuration) : itemsMapped;
  itemsMapped = clearItems(itemsMapped);
  return itemsMapped;

};

function setConfiguration(items, configuration){
  let itemsMapped =  items.map(item=>{
    item.shipping = {
      mode:  configuration.shippingMode,
      free_methods: configuration.shippingFree!=false? [{
        id: configuration.shippingFree,
        rule: {
          free_mode: "country",
          value: null
        }
      }] : null
    };
    item.listing_type_id = configuration.listingType;

    return item
  });
  return itemsMapped;
}

function convertToMercadolivreFormat(items){
  let mappedItems = items.map(arrayItem =>{
    let item =  arrayItem.reduce((obj, item) => {
      obj[item.name] = item.value;
      return obj;
      
    }, {});
    return item;
  });
  return mappedItems;
};



//return item mapped for marketplace
function mapItemforMarketplace(item, mappedAttributes, mappedCategories){
  let categoryMapped = mapCategories(item,mappedCategories);
  let picturesMapped = mapPictures(item);
  let itemId = getItemId(item);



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
  itemMapped.push(picturesMapped);//add pictures mapped
  itemId ? itemMapped.push(itemId) : null; //add id of product if exist on mercado livre

  return itemMapped;
}

//return value of attribute
mappingAttributes = (mappedAt, attributes)=>{
  let value = attributes.reduce((acum, current)=>current.key==mappedAt.hoboxName? acum=current.value: acum,'');
  if(mappedAt.options){
   value = mapOptions(mappedAt.options,value);
  }
  return value;
}

function mapOptions(options, value){
  return options.reduce((option, current)=> current.value==value? option = current.ml: option,'');
}

function mapPictures(item){
  let imagesArray = [];
  imagesArray = item.images.map(img=>{
    return {"source": img}
  });
  return {
    name: 'pictures',
    value: imagesArray
  }
}


function getItemId(item){
  if(item.marketplaces && item.marketplaces.mercadolivre)
    return {
      name: 'id',
      value :item.marketplaces.mercadolivre.id
    }
}


function mapCategories(item,mappedCategories){
  categoryDefault = 'MLB3530';
  let reducer  = function(cat,current){
    for(let i = 0; i < item.categories.length;i++){
      if(item.categories[i].id == current.hobox)
        cat = current.marketplace;
    }
    return cat;
  };
  let categoryId = mappedCategories? mappedCategories.reduce(reducer, categoryDefault) : categoryDefault;
  return {
    name: 'category_id',
    value: categoryId
  }

};

function clearItems(items){
  return items.map(item=>{
    if(!item.shipping)
      item.shipping = {};
    
    if( item['dimensions.height'] && item['dimensions.width'] && item['dimensions.length'] && item.weight)
      item.shipping.dimensions=`${item['dimensions.height']}x${item['dimensions.height']}x${item['dimensions.length']},${item.weight}`;
    
    delete item['dimensions.height'];
    delete item['dimensions.width'];
    delete item['dimensions.length'];
    delete item.weight;
    delete item.promotional_price;
    item['currency_id'] ='BRL';
    item['description'] = { "plain_text" : item.description.replace(/<br\s*[\/]?>/gi, "\n").replace(/<[^>]*>?/gm, '') }
    let attributes = [];

    for(t in item){
      if(item[t]=='' || item[t]==undefined)
        delete item[t]
    }

    for(t in item){
      if(t.includes('attributes')){
        let splited = t.split('.');
        let attributeName = '';
        if(splited.length <= 2){        
          attributeName =  splited[1];
          attributes.push({id:attributeName, value_name:item[t]});
        }
        delete item[t];
      }
      
    }
    item.attributes = attributes;

    return item;
  });

}


    //formato de produto do mercado livre
  /*  let formatedML = {
      currency_id:"MLB", ob usar id de moedda
      title:'', ob
      description: '', ob
      condition:'',
      category_id: '', ob
      available_quantity:'', ob
      pictures:'', ob
      price: double, ob
      custom_field_id: '', ob

      listing_type_id:'', ob
      warranty:'' verificar type and time
      payment type verificar
      shipping verificar

      attributos optativos depois
   }; */

