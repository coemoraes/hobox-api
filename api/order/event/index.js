const events = require("../../../service/event");

exports.onUpdateOrderFromMagento = () => {
  console.log("event update Info order from magento");
  events.emit("onUpdateOrderFromMagento", {});
};
