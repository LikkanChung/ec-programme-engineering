import express, { ErrorRequestHandler } from 'express';
import swaggerUi from 'swagger-ui-express';
import specification from './openapi.json';
import routes from './routes';

const app = express();

app.use(express.json());
app.get('/openapi.json', (_req, res) => {
  res.json(specification);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specification));
app.use('/api/v1', routes);

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error('Request failed:', error);
  res.status(500).json({ error: 'Internal server error' });
};

app.use(handleError);

export default app;
