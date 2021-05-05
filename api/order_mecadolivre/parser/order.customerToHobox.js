module.exports = (buyer, billing_info) => {
  return {
    firstName: buyer.first_name,
    lastName: buyer.last_name,
    nickname: buyer.nickname,
    email: buyer.email,
    vatNumber: billing_info.additional_info['DOC_NUMBER'].value,
    phones: [
      `${buyer.phone && buyer.phone.area_code ? buyer.phone.area_code : ""} ${
        buyer.phone && buyer.phone.number ? buyer.phone.number : ""
      }`,
      `${buyer.alternative_phone && buyer.alternative_phone.area_code} ${
        buyer.alternative_phone && buyer.alternative_phone.number
          ? buyer.alternative_phone.number
          : ""
      }`,
    ],
  };
};
