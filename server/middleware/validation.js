const Joi = require('joi');

const statsSchema = Joi.object({
  username: Joi.string().trim().regex(/^[a-zA-Z0-9_]+$/).message('"username" must only contain alphanumeric characters and underscores').max(100).required(),
  level: Joi.number().integer().min(1).max(80).allow(null, ''),
  distanceWalked: Joi.number().min(0).max(1000000).allow(null, ''),
  caught: Joi.number().integer().min(0).max(99999999).allow(null, ''),
  stopVisited: Joi.number().integer().min(0).max(99999999).allow(null, ''),
  totalXp: Joi.number().integer().min(0).max(2000000000).allow(null, ''),
  stardust: Joi.number().integer().min(0).max(99999999999).allow(null, ''),
  entryName: Joi.string().trim().regex(/^[a-zA-Z0-9\s\-_!?.,()/'"]+$/).message('"entryName" must only contain standard text characters').max(100).allow(null, ''),
  createdAt: Joi.alternatives().try(Joi.date().iso(), Joi.string(), Joi.date()).allow(null, ''),
  uploadedAt: Joi.alternatives().try(Joi.date().iso(), Joi.string(), Joi.date()).allow(null, ''),
  rawOcrText: Joi.string().max(200000).allow(null, '')
});

const validateStats = (req, res, next) => {
  const { error, value } = statsSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const messages = error.details.map(d => d.message).join(', ');
    console.error(`Validation error (Stats): ${messages}`);
    return res.status(400).json({ error: `Validation error: ${messages}` });
  }
  req.body = value;
  next();
};

const preferencesSchema = Joi.object({
  defaultUnit: Joi.string().valid('km', 'mi').allow(null, ''),
  showFunFacts: Joi.boolean().allow(null, ''),
  displayTutorial: Joi.boolean().allow(null, '')
});

const validatePreferences = (req, res, next) => {
  const { error, value } = preferencesSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const messages = error.details.map(d => d.message).join(', ');
    console.error(`Validation error (Preferences): ${messages}`);
    return res.status(400).json({ error: `Validation error: ${messages}` });
  }
  req.body = value;
  next();
};

module.exports = {
  validateStats,
  validatePreferences
};
