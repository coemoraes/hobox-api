const amazonMws =  require('../../../service/amazon');
const superagent = require('superagent');



const ACCESS_ID = amazonMws.keys.AWS_ACCESS_KEY_ID;
const SECRET_KEY = amazonMws.keys.AWS_SECRET_ACCESS_KEY;



const CHILD_CAT_URL = () => "https://browsenodes.com/amazon.com/browseNodeLookup/11260433011.json?awsId="+ACCESS_ID+"&awsSecret="+SECRET_KEY;

const url = () => "https://browsenodes.com/amazon.com/explore.json?awsId="+ACCESS_ID+"&awsSecret="+SECRET_KEY;

const teste = "https://www.browsenodes.com/amazon.com/explore.json";
module.exports = async (req, res) => {

    console.log(CHILD_CAT_URL());
    try {
        const result = await superagent
          .get(CHILD_CAT_URL());
        res.json(JSON.parse(result.text));
        } catch(err) {
        console.log(err);
      }

};
