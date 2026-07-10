const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v0");

const version = "v0";

// Add your v0-specific routes here
// Example:
// router.get('/v0/my-page', function (req, res) {
//   res.render(version + '/my-page')
// })

module.exports = router
