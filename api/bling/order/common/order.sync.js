const http = require('https');
const Api = require('../../service/api');
const apiKeyDefault = "b1a36f6914ad80a590edb5815d5c83be816be9f8";

module.exports =  async (apikey = apiKeyDefault) => {
    return Api.getOrders(apikey);

   /*  return new Promise(function(resolve, reject){

            http.get(`https://bling.com.br/Api/v2/pedidos/json/?apikey=${apikey}&filters=dataAlteracao[28/05/2020 TO 30/05/2020]`, function(res) {
                let data = '';
                res.on('data', function(stream) {
                    data += stream;
                });
                res.on('end', function(){
                    resolve(JSON.parse(data));       
                });
            }).on("error", (err) => {
                reject("Error: " + err.message);
            })
    }); */
};