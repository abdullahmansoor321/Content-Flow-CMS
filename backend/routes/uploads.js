const express = require('express');
const multer = require('multer');
const streamifier = require('streamifier');
const router = express.Router();
const cloudinary = require('cloudinary').v2;
const auth = require('../middleware/auth');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// File validation helper
const validateFile = (file) => {
  const allowedTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/quicktime', 'video/webm',
    'application/pdf', 'text/plain', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  if (!allowedTypes.includes(file.type)) {
    throw new Error(`File type ${file.type} not allowed`);
  }
  
  if (file.size > maxSize) {
    throw new Error('File size exceeds 10MB limit');
  }
  
  return true;
};

// Get signed upload parameters for direct client upload
router.post('/sign', auth, (req, res) => {
  try {
    const { files } = req.body;
    
    if (!files || !Array.isArray(files)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Files metadata array required' 
      });
    }

    // Validate all files before generating signatures
    try {
      files.forEach(validateFile);
    } catch (error) {
      return res.status(400).json({ 
        success: false, 
        error: error.message 
      });
    }

    // Generate signature for each file
    const signatures = files.map((file, index) => {
      const timestamp = Math.round(new Date().getTime() / 1000) + index;
      const publicId = `posts/${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      
      const paramsToSign = { 
        timestamp,
        folder: 'posts',
        public_id: publicId,
        resource_type: 'auto'
      };
      
      // Add transformation for images
      if (file.type.startsWith('image/')) {
        paramsToSign.transformation = 'q_auto,f_auto';
      }
      
      const signature = cloudinary.utils.api_sign_request(
        paramsToSign, 
        process.env.CLOUDINARY_API_SECRET
      );
      // Debug logging (helpful during development)
      console.log('[uploads/sign] paramsToSign=', paramsToSign, 'publicId=', publicId, 'signature=', signature);
      
      return {
        signature,
        timestamp,
        public_id: publicId,
        api_key: process.env.CLOUDINARY_API_KEY,
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        folder: 'posts',
        resource_type: 'auto',
        ...(paramsToSign.transformation && { transformation: paramsToSign.transformation })
      };
    });
    
    return res.json({ 
      success: true, 
      signatures,
      upload_url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/auto/upload`
    });
    
  } catch (error) {
    console.error('Upload signing error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to generate upload signature' 
    });
  }
});

// Validate uploaded files after direct upload
router.post('/complete', auth, async (req, res) => {
  try {
    const { files } = req.body;
    
    if (!Array.isArray(files)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Files array required' 
      });
    }

    // Verify files exist in Cloudinary and format response
    const verifiedFiles = files.map(file => ({
      url: file.secure_url || file.url,
      type: file.resource_type === 'image' ? 'image' : 
            file.resource_type === 'video' ? 'video' : 'file',
      name: file.original_filename || file.public_id.split('/').pop(),
      public_id: file.public_id,
      size: file.bytes,
      width: file.width,
      height: file.height
    }));
    
    return res.json({ 
      success: true, 
      files: verifiedFiles 
    });
    
  } catch (error) {
    console.error('Upload completion error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to process upload completion' 
    });
  }
});

// Delete uploaded file (cleanup)
router.delete('/delete/:publicId', auth, async (req, res) => {
  try {
    const publicId = decodeURIComponent(req.params.publicId);
    const result = await cloudinary.uploader.destroy(publicId);
    
    return res.json({ 
      success: true, 
      result: result.result === 'ok' ? 'deleted' : result.result 
    });
    
  } catch (error) {
    console.error('Delete error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to delete file' 
    });
  }
});

module.exports = router;

// Fallback proxy upload endpoint (multipart/form-data) — useful if client direct upload fails
// Use multer memory storage to stream the file to Cloudinary without saving to disk
const upload = multer({ storage: multer.memoryStorage() });

router.post('/proxy', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });

    const streamifier = require('streamifier');

    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'posts', resource_type: 'auto' },
      (error, result) => {
        if (error) {
          console.error('Cloudinary proxy upload error:', error);
          return res.status(502).json({ success: false, error: error.message || 'Upload failed' });
        }
        return res.json({ success: true, result });
      }
    );

    streamifier.createReadStream(req.file.buffer).pipe(uploadStream);

  } catch (error) {
    console.error('Proxy upload endpoint error:', error);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Stream a Cloudinary-stored image by public_id through the server so the client doesn't get raw provider URLs
// Public endpoint (no auth) — keep simple but you can add auth if you want to restrict access
router.get('/image/:publicId', async (req, res) => {
  try {
    const publicId = decodeURIComponent(req.params.publicId);
    // Fetch resource metadata from Cloudinary
    let resource;
    try {
      resource = await cloudinary.api.resource(publicId, { resource_type: 'image' });
    } catch (err) {
      // If Cloudinary can't find it as image, try 'auto'
      try { resource = await cloudinary.api.resource(publicId, { resource_type: 'auto' }); } catch (e) {}
    }

    if (!resource || !(resource.secure_url || resource.url)) {
      return res.status(404).json({ success: false, error: 'Image not found' });
    }

    const targetUrl = resource.secure_url || resource.url;

    // Stream the remote image back to the client
    const https = require('https');
    https.get(targetUrl, (proxyRes) => {
      // Forward content-type and cache headers where possible
      res.setHeader('Content-Type', proxyRes.headers['content-type'] || 'image/*');
      if (proxyRes.headers['cache-control']) res.setHeader('Cache-Control', proxyRes.headers['cache-control']);
      proxyRes.pipe(res);
    }).on('error', (err) => {
      console.error('Error proxying image:', err);
      res.sendStatus(502);
    });

  } catch (error) {
    console.error('Image proxy error:', error);
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});
