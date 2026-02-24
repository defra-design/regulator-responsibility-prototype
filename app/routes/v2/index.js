const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v2");

const { registerDashboardRoutes } = require('./dashboard')
const { registerActionRoutes } = require('./actions')
registerDashboardRoutes(router)
registerActionRoutes(router)

module.exports = router;
