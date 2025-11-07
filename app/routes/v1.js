const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/baseline");

const version = "v1";

router.get("/v1", function (request, response) {
  response.send("v1");
});

// response.redirect('/' + version + '/my-page')
// response.render(version + '/my-page')
