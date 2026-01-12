const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/baseline");

const version = "baseline";

// Add your baseline-specific routes here
// Example:
// router.get('/baseline/my-page', function (req, res) {
//   res.render(version + '/my-page')
// })

module.exports = router
