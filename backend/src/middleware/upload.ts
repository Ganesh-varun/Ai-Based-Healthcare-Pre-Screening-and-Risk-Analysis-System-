import multer from 'multer';

export const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (_req,file,cb) => cb(null, /\.csv$/i.test(file.originalname) &&
        ['text/csv','application/csv','application/vnd.ms-excel','text/plain','application/octet-stream'].includes(file.mimetype)),
    limits: { fileSize: 10*1024*1024, files: 1, fields: 1, fieldSize: 512 }
});
