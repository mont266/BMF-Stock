import { Location, StockCategory, TeamType } from './types';

export const LOCATIONS = [
  Location.FLAMSTEAD,
  Location.LEADING_STORES,
  Location.SECONDARY_STORE,
  Location.UNASSIGNED,
];

export const STOCK_CATEGORIES = [
  StockCategory.METERS,
  StockCategory.FITTINGS,
  StockCategory.TOOLING,
  StockCategory.PPE,
  StockCategory.PLANT,
];

export const DEFAULT_TEAM_TYPES = [
  TeamType.TEAM,
  TeamType.SURVEYOR,
  TeamType.PLUMBERS,
  TeamType.M_GROUP,
  TeamType.KIER_CLANCY,
  TeamType.PRIVATE_SIDE,
  TeamType.GV_GALLAGHERS_CELTIC_SURVEYS,
  TeamType.THAMES,
  TeamType.OFFICE_STAFF,
  TeamType.SOUTHEAST_WATER,
];
