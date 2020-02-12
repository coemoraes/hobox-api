FROM mongo

COPY init.json /init.json
CMD mongoimport --host mongo --db api_hub --collection user --type json --file /init.json --jsonArray