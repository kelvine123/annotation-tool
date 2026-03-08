const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require("path");

const app = express();

app.use(cors());
app.use(bodyParser.json());

// serve static files (html, css, js)
app.use(express.static(path.join(__dirname)));

// ================= DATABASE =================
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '/*yEHU9.T:xPw@k',
    database: 'annotations_db'
});

db.connect(err => {
    if (err) throw err;
    console.log("MySQL Connected");
});


// ================= SAVE ROW =================
app.post('/save-row', (req, res) => {

    const { annotator_name, timestamp_str, cue_number, email, category } = req.body;

    const sql = `
    INSERT INTO annotations
    (annotator_name, timestamp_str, cue_number, email, category)
    VALUES (?,?,?,?,?)
    ON DUPLICATE KEY UPDATE
    email = VALUES(email),
    category = VALUES(category)
    `;

    db.query(sql, [annotator_name, timestamp_str, cue_number, email, category], err => {

        if (err) return res.status(500).send(err);

        res.send({ success: true });

    });

});


// ================= EXPORT ALL =================
app.get('/export', (req, res) => {

    db.query("SELECT * FROM annotations", (err, results) => {

        if (err) return res.status(500).send(err);

        res.send(results);

    });

});


// ================= EXPORT BY TIMESTAMP =================
app.get('/export/:timestamp', (req, res) => {

    const ts = req.params.timestamp;

    db.query(
        "SELECT * FROM annotations WHERE timestamp_str=?", [ts],
        (err, results) => {

            if (err) return res.status(500).send(err);

            res.send(results);

        });

});


// ================= START SERVER =================
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Server running on port " + PORT);
});