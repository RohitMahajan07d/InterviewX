import * as historyService from '../services/history.service.js';

const parsePaginationValue = (value, fallback, maximum, label) => {
  if (value === undefined) return fallback;
  if (
    typeof value !== 'string' ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) > maximum
  ) {
    const error = new Error(`${label} must be a positive integer no greater than ${maximum}.`);
    error.statusCode = 400;
    throw error;
  }
  return Number(value);
};

export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const result = await historyService.getDashboardAnalytics(req.user._id);
    return res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getHistory = async (req, res, next) => {
  try {
    const page = parsePaginationValue(req.query.page, 1, 100000, 'Page');
    const limit = parsePaginationValue(req.query.limit, 10, 50, 'Limit');

    const result = await historyService.getUserHistory(req.user._id, page, limit);
    return res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getHistoryItem = async (req, res, next) => {
  try {
    const entry = await historyService.getHistoryEntry(req.params.id, req.user._id);
    return res.json({ success: true, data: entry });
  } catch (error) {
    next(error);
  }
};

export const deleteHistoryItem = async (req, res, next) => {
  try {
    await historyService.deleteHistoryEntry(req.params.id, req.user._id);
    return res.json({ success: true, data: { message: 'Interview deleted' } });
  } catch (error) {
    next(error);
  }
};

export const clearHistory = async (req, res, next) => {
  try {
    const result = await historyService.clearUserHistory(req.user._id);
    return res.json({ success: true, data: { message: 'All history cleared', deletedCount: result.deletedCount } });
  } catch (error) {
    next(error);
  }
};