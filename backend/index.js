const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const usersRouter = require('./routes/users');
const authMiddleware = require('./middleware/auth');
const path = require('path');
// Swagger UI
let swaggerUi;
let YAML;
try {
  swaggerUi = require('swagger-ui-express');
  YAML = require('yamljs');
} catch (err) {
  console.warn('swagger-ui-express or yamljs not installed. API docs will be unavailable. Run `npm install swagger-ui-express yamljs` in backend.');
}

dotenv.config();

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || '*',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests from this IP' }
});
app.use(limiter);

app.use(express.json({ limit: '10mb' }));

// Connect to MongoDB
const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error('MONGO_URI not set');
  process.exit(1);
}

mongoose.connect(mongoUri, { autoIndex: true })
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error', err);
    process.exit(1);
  });

// Public route for health
app.get('/health', (req, res) => res.json({ ok: true }));

// Users route - protected
app.use('/users', authMiddleware, usersRouter);

// Posts and uploads
const postsRouter = require('./routes/posts');
const uploadsRouter = require('./routes/uploads');

app.use('/posts', postsRouter);
app.use('/uploads', uploadsRouter);
app.use('/categories', require('./routes/categories'));
app.use('/tags', require('./routes/tags'));
app.use('/pages', require('./routes/pages'));


// Serve API docs if packages available
if (swaggerUi && YAML) {
  const swaggerDocument = YAML.load(path.join(__dirname, 'swagger.yaml'));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server running on port ${port}`));
