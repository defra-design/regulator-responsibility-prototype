const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v1");

const version = "v1";

router.get("/v1", function (request, response) {
  response.send("v1");
});

router.post("/test-question", function (request, response) {
  var WhereDoYouLive = request.session.data["whereDoYouLive"];
  if (WhereDoYouLive == "england") {
    response.redirect("test-route");
  } else {
    response.redirect("test-route-2");
  }
});