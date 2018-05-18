
module.exports = function(req, res){
  let db = req.db;
  const mercadolivreCredentials = req.mercadolivreCredentials;
  res.json("http://auth.mercadolivre.com.br/authorization?response_type=code&client_id=" +  mercadolivreCredentials.clientId);
}
