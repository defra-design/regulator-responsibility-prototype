//
// For guidance on how to create functions see:
// https://prototype-kit.service.gov.uk/docs/functions
//
const govukPrototypeKit = require('govuk-prototype-kit')
const addFunction = govukPrototypeKit.views.addFunction
const { t, localeUrl } = require('./lib/defra-internal-frontend')

// Called by the defra-internal-frontend package's templates.
addFunction('t', t)
addFunction('localeUrl', localeUrl)
