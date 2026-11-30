const { ZodError } = require('zod');

const formatZodErrors = (error) => {
  return (error.issues || error.errors || []).map((err) => ({
    field: err.path.join('.'),
    message: err.message,
  }));
};

const validate = (schemaOrSchemas) => {
  return async (req, res, next) => {
    try {
      if (!schemaOrSchemas) {
        return next();
      }

      // If a direct Zod schema is passed, validate req.body by default
      if (typeof schemaOrSchemas.parseAsync === 'function') {
        req.body = await schemaOrSchemas.parseAsync(req.body);
        return next();
      }

      if (schemaOrSchemas.body && typeof schemaOrSchemas.body.parseAsync === 'function') {
        req.body = await schemaOrSchemas.body.parseAsync(req.body);
      }

      if (schemaOrSchemas.params && typeof schemaOrSchemas.params.parseAsync === 'function') {
        req.params = await schemaOrSchemas.params.parseAsync(req.params);
      }

      if (schemaOrSchemas.query && typeof schemaOrSchemas.query.parseAsync === 'function') {
        req.query = await schemaOrSchemas.query.parseAsync(req.query);
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: formatZodErrors(error),
        });
      }
      next(error);
    }
  };
};

module.exports = {
  validate,
  formatZodErrors,
};
