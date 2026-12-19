// Port of the request step of plant/selection.ls. PolyPlant names its
// hosts directly; picking species by tag needs Plant's forest tables.
import { raise, error } from '../lambda/core.js';

export function request(options) {
  if (options.query != null) raise(error('Plant species queries are not supported in PolyPlant'));
  return options.plant ?? options;
}
