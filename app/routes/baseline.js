const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/baseline");

const version = "baseline";

router.get("/baseline", function (request, response) {
  response.send("baseline");
});

// response.redirect('/' + version + '/my-page')
// response.render(version + '/my-page')

router.post("/test-question", function (request, response) {
  var WhereDoYouLive = request.session.data["whereDoYouLive"];
  if (WhereDoYouLive == "england") {
    response.redirect("test-route");
  } else {
    response.redirect("test-route-2");
  }
});

module.exports = router
