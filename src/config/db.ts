import { Pool, PoolConfig } from 'pg';
import logger from '../utils/logger.js';

const config: PoolConfig = {
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'recipes_db',
    password: process.env.DB_PASSWORD || 'password',
}

const pool = new Pool(config);

pool.on('error', (err) => {
    logger.error(err, 'Unexpected error on idle client');
});

export default pool;