const handle = require("../controller");
const events = require("../../../service/event");

module.exports.run = function () {
  console.log("entrou no run update status de conexão");
  events.on("updateConnMagento", action);
};

function action(params) {
  console.log("o evento updateConnMagento disparou");
  handle.updateConnMagento(params.owner, params.statusConn);
}
