const multer = require('multer');
const path = require('path');

// Set storage engine
const storage = multer.diskStorage({
    destination: path.join(__dirname, '../uploads/'),
    filename: function (req, file, cb) {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});

// Init upload
const upload = multer({
    storage: storage,
    limits: { fileSize: 5000000 }, // 5MB limit
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
});

function checkFileType(file, cb) {
    // Allowed ext
    const extname = /pdf|docx/.test(path.extname(file.originalname).toLowerCase());
    // Check mime
    const mimetype = /pdf|vnd.openxmlformats-officedocument.wordprocessingml.document|msword/.test(file.mimetype);

    if (mimetype || extname) {
        return cb(null, true);
    } else {
        cb(new Error('Error: PDFs and DOCX files only!'));
    }
}

module.exports = upload;
