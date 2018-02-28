
exports.getConfig = function(plataform){
    let config = {
        host:  plataform.settings.url,
        port: 443,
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
        formatedOrder = {
            status: order.status.value,
            customer_firstname: order.buyer.firstName,
            customer_lastname: order.buyer.lastName,
            customer_email: order.buyer.email,
            customer_dob: '',
            hobox_code: 'Mercadolivre-' + order.id,
            shipping_description: order.shippingMethod,
            shipping_amount: order.shippingCost,
            billing_address: {
                firstname: order.buyer.firstName,
                lastname: order.buyer.lastName,
                company: '',
                vat_number: order.buyer.vatNumber,
                street: order.billingAddress.street,
                number: order.billingAddress.number,
                complement: order.billingAddress.complement,
                neighborhood: order.billingAddress.neighborhood,
                city: order.billingAddress.city,
                region: order.billingAddress.region.id.replace('BR-',''),
                postcode: order.billingAddress.postcode,
                country_id: order.billingAddress.country.id,
                telephone: order.billingAddress.phone,
                secondary_phone: '',
                fax: '',
            },
            shipping_address: {
                firstname: order.buyer.firstName,
                lastname: order.buyer.lastName,
                company: '',
                vat_number: order.buyer.vatNumber,
                street: order.shippingAddress.street,
                number: order.shippingAddress.number,
                complement: order.shippingAddress.complement,
                neighborhood: order.shippingAddress.neighborhood,
                city: order.shippingAddress.city,
                region: order.shippingAddress.region.id.replace('BR-',''),
                postcode: order.shippingAddress.postcode,
                country_id: order.shippingAddress.country.id,
                telephone: order.shippingAddress.phone,
                secondary_phone: '',
                fax: '',
            },
            items: itemsCurrent
        }
    }else{
        formatedOrder = {
            status: order.status.value,
            customer_firstname: order.buyer.firstName,
            customer_lastname: order.buyer.lastName,
            customer_email: order.buyer.email,
            customer_dob: '',
            hobox_code: 'Mercadolivre-' + order.id,
            billing_address: {
                firstname: order.buyer.firstName,
                lastname: order.buyer.lastName,
                company: '',
                vat_number: order.buyer.vatNumber,
                street: '',
                number: '',
                complement: '',
                neighborhood: '',
                city: '',
                region: '',
                postcode: '',
                country_id: '',
                telephone: order.buyer.phones[0],
                secondary_phone:'',
                fax: '',
            },
            shipping_address: {
                firstname: order.buyer.firstName,
                lastname: order.buyer.lastName,
                company: '',
                vat_number: order.buyer.vatNumber,
                street: '',
                number: '',
                complement:'',
                neighborhood: '',
                city: '',
                region: '',
                postcode: '',
                country_id: '',
                telephone: order.buyer.phones[0],
                secondary_phone: '',
                fax: '',
            },
            items: itemsCurrent
        }
    }

    return formatedOrder;
}