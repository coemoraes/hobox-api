#run api on server
cd ../
npm install
export PORT=8080
export NODE_ENV='production'
export HOST='https://www.hobox.com.br:8080'
export PROTOCOL=https
pm2 reload all