const express = require('express');
const path = require('path');
const { authenticateToken } = require('../middleware/auth');
const { uploadSingle, uploadMultiple, deleteFile, getFileUrl } = require('../middleware/upload');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Upload profile image
router.post('/profile-image', authenticateToken, uploadSingle('profileImage'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('No file uploaded', 400);
    }

    const fileUrl = getFileUrl(req, req.file.path);

    res.json({
      success: true,
      message: 'Profile image uploaded successfully',
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        url: fileUrl,
        path: req.file.path
      }
    });

  } catch (error) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      deleteFile(req.file.path);
    }
    next(error);
  }
});

// Upload product image
router.post('/product-image', authenticateToken, uploadSingle('productImage'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('No file uploaded', 400);
    }

    const fileUrl = getFileUrl(req, req.file.path);

    res.json({
      success: true,
      message: 'Product image uploaded successfully',
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        url: fileUrl,
        path: req.file.path
      }
    });

  } catch (error) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      deleteFile(req.file.path);
    }
    next(error);
  }
});

// Upload document (business license, etc.)
router.post('/document', authenticateToken, uploadSingle('document'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('No file uploaded', 400);
    }

    const fileUrl = getFileUrl(req, req.file.path);

    res.json({
      success: true,
      message: 'Document uploaded successfully',
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        url: fileUrl,
        path: req.file.path
      }
    });

  } catch (error) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      deleteFile(req.file.path);
    }
    next(error);
  }
});

// Upload multiple files
router.post('/multiple', authenticateToken, uploadMultiple('files', 5), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new AppError('No files uploaded', 400);
    }

    const uploadedFiles = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      url: getFileUrl(req, file.path),
      path: file.path
    }));

    res.json({
      success: true,
      message: `${req.files.length} files uploaded successfully`,
      data: {
        files: uploadedFiles,
        count: req.files.length
      }
    });

  } catch (error) {
    // Clean up uploaded files if error occurs
    if (req.files) {
      req.files.forEach(file => {
        deleteFile(file.path);
      });
    }
    next(error);
  }
});

// Upload chat file
router.post('/chat-file', authenticateToken, uploadSingle('chatFile'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('No file uploaded', 400);
    }

    const fileUrl = getFileUrl(req, req.file.path);

    res.json({
      success: true,
      message: 'Chat file uploaded successfully',
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        url: fileUrl,
        path: req.file.path
      }
    });

  } catch (error) {
    // Clean up uploaded file if error occurs
    if (req.file) {
      deleteFile(req.file.path);
    }
    next(error);
  }
});

// Delete uploaded file
router.delete('/file/:filename', authenticateToken, async (req, res, next) => {
  try {
    const { filename } = req.params;
    const { folder = 'uploads' } = req.query;

    // Construct file path
    const filePath = path.join(folder, filename);
    
    // Security check - ensure file path is within uploads directory
    const normalizedPath = path.normalize(filePath);
    if (!normalizedPath.startsWith('uploads')) {
      throw new AppError('Invalid file path', 400);
    }

    const deleted = deleteFile(normalizedPath);

    if (deleted) {
      res.json({
        success: true,
        message: 'File deleted successfully'
      });
    } else {
      throw new AppError('File not found or could not be deleted', 404);
    }

  } catch (error) {
    next(error);
  }
});

// Get file info
router.get('/file/:filename', authenticateToken, async (req, res, next) => {
  try {
    const { filename } = req.params;
    const { folder = 'uploads' } = req.query;

    // Construct file path
    const filePath = path.join(folder, filename);
    
    // Security check
    const normalizedPath = path.normalize(filePath);
    if (!normalizedPath.startsWith('uploads')) {
      throw new AppError('Invalid file path', 400);
    }

    const fullPath = path.join(process.cwd(), normalizedPath);
    const fs = require('fs');

    if (!fs.existsSync(fullPath)) {
      throw new AppError('File not found', 404);
    }

    const stats = fs.statSync(fullPath);
    const fileUrl = getFileUrl(req, normalizedPath);

    res.json({
      success: true,
      data: {
        filename: filename,
        size: stats.size,
        url: fileUrl,
        path: normalizedPath,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime
      }
    });

  } catch (error) {
    next(error);
  }
});

// Get upload statistics
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    const fs = require('fs');
    const path = require('path');

    const getDirectorySize = (dirPath) => {
      let totalSize = 0;
      let fileCount = 0;

      if (!fs.existsSync(dirPath)) {
        return { size: 0, count: 0 };
      }

      const files = fs.readdirSync(dirPath);
      
      files.forEach(file => {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);
        
        if (stats.isFile()) {
          totalSize += stats.size;
          fileCount++;
        }
      });

      return { size: totalSize, count: fileCount };
    };

    const uploadDirs = [
      { name: 'profiles', path: path.join(process.cwd(), 'uploads/profiles') },
      { name: 'products', path: path.join(process.cwd(), 'uploads/products') },
      { name: 'documents', path: path.join(process.cwd(), 'uploads/documents') },
      { name: 'chat', path: path.join(process.cwd(), 'uploads/chat') }
    ];

    const stats = {};
    let totalSize = 0;
    let totalFiles = 0;

    uploadDirs.forEach(dir => {
      const dirStats = getDirectorySize(dir.path);
      stats[dir.name] = {
        size: dirStats.size,
        count: dirStats.count,
        sizeFormatted: `${(dirStats.size / (1024 * 1024)).toFixed(2)} MB`
      };
      totalSize += dirStats.size;
      totalFiles += dirStats.count;
    });

    res.json({
      success: true,
      data: {
        directories: stats,
        total: {
          size: totalSize,
          count: totalFiles,
          sizeFormatted: `${(totalSize / (1024 * 1024)).toFixed(2)} MB`
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
