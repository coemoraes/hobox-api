exports.getMercadoLivreCustomer = function(buyer){

  return {
      firstName: buyer.first_name,
      lastName: buyer.last_name,
      nickname: buyer.nickname,
      email: buyer.email,
      vatNumber: buyer.billing_info.doc_number,
      phones: [
          `${buyer.phone.area_code ? buyer.phone.area_code : ''} ${buyer.phone.number ? buyer.phone.number : ''}`,
          `${buyer.alternative_phone.area_code} ${buyer.alternative_phone.number}`
      ],
  }

};
