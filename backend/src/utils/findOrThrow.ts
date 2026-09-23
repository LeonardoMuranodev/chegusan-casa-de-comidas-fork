import { Model, ModelStatic } from 'sequelize';
import { ApiError } from './ApiError';

export async function findOrThrow<T extends Model>(
  model: ModelStatic<T>,
  id: string,
  code: string,
  message: string,
  statusCode = 404,
): Promise<T> {
  const instance = await model.findByPk(id);
  if (!instance) {
    throw new ApiError(code, message, statusCode);
  }
  return instance;
}
