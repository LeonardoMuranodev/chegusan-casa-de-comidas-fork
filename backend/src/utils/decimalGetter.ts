import { Model } from 'sequelize';

export function decimalGetter(this: Model, field: string) {
  const value = this.getDataValue(field as never);
  return value === null ? null : Number(value);
}
