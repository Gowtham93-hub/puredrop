import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodEffects } from 'zod';
import { sanitizeObject } from '../utils/sanitize.js';

type ZodSchemaType = AnyZodObject | ZodEffects<AnyZodObject>;

export function validate(schema: {
  body?: ZodSchemaType;
  query?: ZodSchemaType;
  params?: ZodSchemaType;
}) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (req.body && typeof req.body === 'object') {
        req.body = sanitizeObject(req.body);
      }
      if (schema.body) {
        req.body = schema.body.parse(req.body);
      }
      if (schema.query) {
        req.query = schema.query.parse(sanitizeObject(req.query));
      }
      if (schema.params) {
        req.params = schema.params.parse(sanitizeObject(req.params));
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
