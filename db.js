const {Pool} = require('pg');
const pool = new Pool({
    user: 'postgres',
    password: 'aliss_3046',
    host: 'localhost',
    port: '5432',
    database: 'math_analys'
});
pool.connect()
    .then(() => console.log('Подключена бд'))
    .catch(err => console.error('Ошибка подключения:', err.message));
module.exports = pool;