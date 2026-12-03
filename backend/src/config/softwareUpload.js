const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'src/uploads/software');
    },

    filename: function (req, file, cb) {
        const extension = path.extname(file.originalname);

        const fileName =
            `software-${Date.now()}${extension}`;

        cb(null, fileName);
    }
});

const uploadSoftware = multer({
    storage: storage,

    limits: {
        fileSize: 500 * 1024 * 1024
    }
});

module.exports = uploadSoftware;