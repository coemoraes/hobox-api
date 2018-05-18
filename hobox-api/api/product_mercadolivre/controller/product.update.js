
module.exports = async function(req,res){
  let Meli = await getMeli(req);
  const meliObject = Meli.meliObject;
  //get product list for update
  //map products
  //send to mercado livre for update



  async function sendApi(items, meliObject){
    items.forEach(async item => {
      console.log(item);
      let result = await meliObject.putAsync(`/items/${item.id}`,item);
    });
  }


}