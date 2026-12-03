module.exports = {

    version: 3,

    name: '003_create_notifications',

    up: async (client) => {

        await client.query(`

            CREATE TABLE IF NOT EXISTS notifications (

                id SERIAL PRIMARY KEY,

                notification_type VARCHAR(30) NOT NULL,

                recipient_name VARCHAR(150),

                recipient_email VARCHAR(255),

                recipient_phone VARCHAR(20),

                title VARCHAR(255),

                message TEXT NOT NULL,

                status VARCHAR(30) DEFAULT 'Pending',

                provider_response TEXT,

                sent_at TIMESTAMP,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

            );

        `);

    }

};