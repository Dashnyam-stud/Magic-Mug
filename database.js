
const mysql = require("mysql2");
require("dotenv").config();

// Create MySQL database connection
const connection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

// Connect to MySQL
connection.connect(function (error) {

    if (error) {
        console.error("Database connection failed:", error.message);
        return;
    }

    console.log("Connected to Magic Mug database successfully!");

});

// Export the database connection
module.exports = connection;
