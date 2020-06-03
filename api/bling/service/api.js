const http = require('https');

const Api = {
    getOrders : async(apikey) =>  requestApi(apikey,'pedidos'),
    test: async(apikey) => requestApi(apikey,'pedidos')
};

async function  requestApi(apikey,resource){

    return new Promise(function(resolve, reject){

            http.get(`https://bling.com.br/Api/v2/${resource}/json/?apikey=${apikey}&filters=dataAlteracao[28/05/2020 TO 30/05/2020]`, function(res) {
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
    });
};


module.exports = Api;