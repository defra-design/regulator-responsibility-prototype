const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v2");

const { registerDashboardRoutes } = require('./dashboard')
registerDashboardRoutes(router)

module.exports = router;
