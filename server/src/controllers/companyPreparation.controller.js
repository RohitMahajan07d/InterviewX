import mongoose from 'mongoose';
import * as companyPreparationService from '../services/companyPreparation.service.js';

const respondWithError = (res, error) => {
  if (Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 500) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    return res.status(400).json({
      success: false,
      message: 'The request contains invalid data.',
    });
  }

  console.error('Company preparation request failed:', error.name || 'UnknownError');
  return res.status(500).json({
    success: false,
    message: 'Unable to complete this request right now.',
  });
};

const handle = (action) => async (req, res) => {
  try {
    return await action(req, res);
  } catch (error) {
    return respondWithError(res, error);
  }
};

export const listCompanies = handle(async (_req, res) => {
  const companies = await companyPreparationService.listActiveCompanies();
  return res.json({ success: true, data: companies });
});

export const getCompany = handle(async (req, res) => {
  const company = await companyPreparationService.getActiveCompany(req.params.slug);
  return res.json({ success: true, data: company });
});

export const listCompanyQuestions = handle(async (req, res) => {
  const result = await companyPreparationService.listCompanyQuestions(
    req.params.slug,
    req.query
  );
  return res.json({ success: true, data: result });
});

export const getQuestion = handle(async (req, res) => {
  const question = await companyPreparationService.getQuestionDetail(req.params.id);
  return res.json({ success: true, data: question });
});

export const listBookmarks = handle(async (req, res) => {
  const bookmarks = await companyPreparationService.listUserBookmarks(req.user._id);
  return res.json({ success: true, data: bookmarks });
});

export const createBookmark = handle(async (req, res) => {
  const result = await companyPreparationService.createQuestionBookmark(
    req.user._id,
    req.params.id
  );
  return res
    .status(result.created ? 201 : 200)
    .json({ success: true, data: result.bookmark });
});

export const deleteBookmark = handle(async (req, res) => {
  const result = await companyPreparationService.deleteQuestionBookmark(
    req.user._id,
    req.params.id
  );
  return res.json({ success: true, data: result });
});

export const markQuestionPracticed = handle(async (req, res) => {
  const result = await companyPreparationService.markQuestionPracticed(
    req.user._id,
    req.params.id
  );
  return res.json({ success: true, data: result });
});

export const submitExperience = handle(async (req, res) => {
  const result = await companyPreparationService.submitInterviewExperience(
    req.user._id,
    req.body
  );
  return res.status(201).json({ success: true, data: result });
});
