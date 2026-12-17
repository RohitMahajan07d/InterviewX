import Company from '../models/Company.model.js';

export const COMPANY_METADATA = [
  { slug: 'google', name: 'Google', aliases: [] },
  { slug: 'amazon', name: 'Amazon', aliases: ['AWS'] },
  { slug: 'microsoft', name: 'Microsoft', aliases: [] },
  {
    slug: 'tcs',
    name: 'TCS',
    aliases: ['Tata Consultancy Services'],
  },
  { slug: 'infosys', name: 'Infosys', aliases: [] },
  { slug: 'accenture', name: 'Accenture', aliases: [] },
];

export const initializeCompanyMetadata = async (companyModel = Company) => {
  await companyModel.createIndexes();
  return companyModel.bulkWrite(
    COMPANY_METADATA.map(({ slug, name, aliases }) => ({
      updateOne: {
        filter: { slug },
        update: {
          $set: { name, aliases },
          $setOnInsert: { isActive: true },
        },
        upsert: true,
      },
    })),
    { ordered: true }
  );
};
