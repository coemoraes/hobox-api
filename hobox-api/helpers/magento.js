
exports.setConfig = function(plataform){
    let config = {
        host:  plataform.settings.url,
        port: "443",
        xmlrpc_path: plataform.settings.url_api,
        login: plataform.settings.username,
        pass: plataform.settings.password
    }
    return config;
};

exports.formatOrder = function(order){
    let itemsCurrent = order.orderItems.map(itemCurrent=>{
        return {
            sku: itemCurrent.item.seller_custom_field,
            original_price: itemCurrent.unit_price,
            special_price: itemCurrent.unit_price,
            qty: itemCurrent.quantity
        }
    });

    let formatedOrder;

    if(order.shippingAddress){
        //let state = order.shippingAddress.state.id.replace('BR-','');
        formatedOrder = {
            status: order.status,
            customer_firstname: order.buyer.first_name,
            customer_lastname: order.buyer.last_name,
            customer_email: order.buyer.email,
            customer_dob: '',
            skyhub_code: 'Mercadolivre-' + order.id,
            shipping_description: order.shippingMethod,
            shipping_amount: order.shippingCost,
            billing_address: {
                firstname: order.buyer.first_name,
                lastname: order.buyer.last_name,
                company: '',
                vat_number: order.buyer.billing_info.doc_number,
                street: order.shippingAddress.street_name,
                number: order.shippingAddress.street_number,
                complement: order.shippingAddress.comment,
                neighborhood: order.shippingAddress.neighborhood.name,
                city: order.shippingAddress.city.name,
                region: order.shippingAddress.state.id.replace('BR-',''),
                postcode: order.shippingAddress.zip_code,
                country_id: order.shippingAddress.country.id,
                telephone: order.buyer.phone.area_code +' '+order.buyer.phone.number,
                secondary_phone: order.buyer.alternative_phone.area_code+' '+order.buyer.alternative_phone.number,
                fax: '',
            },
            shipping_address: {
                firstname: order.shippingAddress.receiver_name,
                lastname: order.shippingAddress.receiver_name,
                company: '',
                vat_number: order.buyer.billing_info.doc_number,
                street: order.shippingAddress.street_name,
                number: order.shippingAddress.street_number,
                complement: order.shippingAddress.comment,
                neighborhood: order.shippingAddress.neighborhood.name,
                city: order.shippingAddress.city.name,
                region: order.shippingAddress.state.id.replace('BR-',''),
                postcode: order.shippingAddress.zip_code,
                country_id: order.shippingAddress.country.id,
                telephone: order.shippingAddress.receiver_phone,
                secondary_phone: order.buyer.alternative_phone.area_code+' '+order.buyer.alternative_phone.number,
                fax: '',
            },
            items: itemsCurrent        
        }
    }else{
        formatedOrder = {
            status: order.status,
            customer_firstname: order.buyer.first_name,
            customer_lastname: order.buyer.last_name,
            customer_email: order.buyer.email,
            customer_dob: '',
            skyhub_code: 'Mercadolivre-' + order.id,
            billing_address: {
                firstname: order.buyer.firstname,
                lastname: order.buyer.lastname,
                company: '',
                vat_number: order.buyer.billing_info.doc_number,
                street: '',
                number: '',
                complement: '',
                neighborhood: '',
                city: '',
                region: '',
                postcode: '',
                country_id: '',
                telephone: order.buyer.phone.area_code +' '+order.buyer.phone.number,
                secondary_phone: order.buyer.alternative_phone.area_code+' '+order.buyer.alternative_phone.number,
                fax: '',
            },
            shipping_address: {
                firstname: order.buyer.first_name,
                lastname: order.buyer.last_name,
                company: '',
                vat_number: order.buyer.billing_info.doc_number,
                street: '',
                number: '',
                complement:'',
                neighborhood: '',
                city: '',
                region: '',
                postcode: '',
                country_id: '',
                telephone: '',
                secondary_phone: order.buyer.alternative_phone.area_code+' '+order.buyer.alternative_phone.number,
                fax: '',
            },
            items: itemsCurrent        
        }
    }

    return formatedOrder;
}